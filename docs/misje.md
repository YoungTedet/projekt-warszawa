# Misje

## Wspólna podstawa

`main.js` zna tylko listę misji (`Misje` w `src/misje/misje.js`). Nowa misja to klasa dziedzicząca po `Scena` (`src/misje/scena.js`), dodana w `main.js` przez `lista.dodaj(new …)` obok szachisty.

- **Poza sceną** co klatkę działa `krok(dt, me, deska)`. Misja ustawia w nim `podpowiedz`: imię osoby do zagadania albo `{ co: 'wejdź', kto: 'Sklep' }`. `cel()` daje punkt na minimapę (z `trasa: true` także drogę chodnikami na minimapie i w Mapach, liczoną w `trasa.js` z sieci pieszych; z `r` cel jest kołem „mniej więcej tutaj”, a `nazwa` to jego podpis), a `wToku` pierwszeństwo przed misjami nietkniętymi. `menu()` to wpis w zakładce Miasto.
- **Scenę** zaczyna `zacznij(generator, { z, stoi, deska })`. Każde `yield` to jedna klatka. Klocki: `rozmowa(lista)`, `wybor(napisy)`, `kwestia(q)`, `czekaj(s)`, `mrok(0..1)`. W trakcie sceny co klatkę działa `klatka(dt)` i `ruch(dt)`, a `krok` nie.
- **Rozmowa** to lista kwestii i wyborów. Wybór: `{ wybor: [{ …kwestia Oskara, skrot, dalej: […], wynik }] }`. Gracz wskazuje, co powie Oskar, Oskar to mówi, potem idzie `dalej`. `rozmowa` zwraca `wynik` ostatniej odpowiedzi, która go miała.
- **Widok** w każdej rozmowie jest z oczu Oskara (zasada Tadeusza z 28.12.2026: zawsze). Robi to `oczyRozmowy()` w `scena.js`: patrzy na rozmówcę, a przy kwestii z polem `patrz` zerka na punkt z `this.naCo`. `this.patrz` przytrzymuje wzrok na punkcie. Prawa gałka albo mysz przy krawędzi ekranu obraca głowę. Misja może podać własny widok w `zOczuOskara(dt)`.
- **Słowa zmieniają grę**: odpowiedź z polem `skutek` trafia do metody `skutek(s)` misji.
- **Kilku rozmówców**: `this.osoby = { T: postac, J: postac }`; litera z `kto` wskazuje, kto mówi i na kogo patrzy Oskar.
- **Wejście** jest w `this.we`: dx, dy, a, b, x, y, nr (naciśnięcia) oraz lx, ly, rx, ry, mx, my, trzymaA, bieg (swobodny ruch). `chodzi = true` pozwala złapać kursor.
- **Własne wnętrze**: `rysuj(post, sky)` zwraca true, gdy misja sama narysowała klatkę.
- **Postać** (`postac.js`) rusza się tylko klipami z `clips.js`. Klipy nagrane (`n…`, `g…`, `r…`) są wyłącznie w teksturze na karcie, więc `robi()` zamienia je na `idle` i ostrzega w konsoli. Inny ruch napisz jako pozę w `NA_ZYWO`.

## 1. Szachista z iglicy

Przy iglicy czeka Jonasz, kolega ze spotu. Macha i woła „Oskaaar!”, gdy gracz jest bliżej niż 38 m, i opowiada, że ktoś zajął murek. Potem trzeba pogadać z szachistą (można też podejść do niego od razu). W obu rozmowach gracz wybiera, co powie Oskar.

Na najlepszym murku przy iglicy (obelisk od strony placu przed Pałacem) siedzi Tentacion X, gra sam ze sobą w szachy i prowadzi z tego stream. Oskar prosi go, żeby się przesiadł, i kończy się zakładem o partię. Wygrana zwalnia murek, a szachista przenosi się na ławkę na skraju placu. Pozostałe murki iglicy działają cały czas.

Jak wejść: podejść i nacisnąć E albo B na padzie. Skrót: `?misja=szachista` w adresie albo menu, zakładka Miasto, „Misja: szachista z iglicy”.

- Gracz ma białe, trzy cofnięcia ruchu i może przerwać partię: wraca do niej z tą samą pozycją (`localStorage`, klucz `warszawa.misje`).
- Po przegranej albo remisie jest rewanż, a po przegranej Jonasz woła, że ma pomysł: cztery piwa, dwa dla szachisty i dwa dla Oskara. Po piwie Tentacion X gra na `ELO_PO_PIWIE` (300), aż do wygranej Oskara. Oskar pyta go o wiek, a on ma 22 lata.
- Gdy Oskar pije, cały obraz robi obrót (`kreci()`), a do końca partii lekko się kołysze. Systemowe ograniczenie ruchu to wyłącza.
- W trakcie partii Tentacion X cały czas gada, zależnie od przebiegu gry. Oskar odpowiada bez przerywania: LB, RB, RT na padzie, 1, 2, 3 na klawiaturze albo klik. Dwa podpuszczenia i gra od ręki (elo −100), dwie zaczepki i się skupia (elo +100), spokojna odpowiedź cofa o krok. Liczą się też odpowiedzi sprzed partii. Po wygranej można grać na ławce dla zabawy.
- Tentacion X to parodia szachowego streamera (pomysł Tadeusza z 29.12.2026): mówi do czatu, a każdą wpadkę tłumaczy planem. Wymyślona postać: w grze jest tylko ksywa, bez nazwiska, twarzy, logo i cytatów prawdziwej osoby.
- Obok niego leży oparty o termos telefon, który nagrywa partię. Na ekranie widać „Na żywo”, liczbę widzów, planszę z bieżącą pozycją i czat. Ten sam czat jest w lewym dolnym rogu ekranu i reaguje na ruchy, piwo i oszustwa; na małym ekranie znika.
- Po piwie Oskar może oszukać, najwyżej dwa razy na partię: LT albo Q odwraca uwagę przeciwnika (trzy sposoby, każdy raz, 8–10 s), a wtedy zamienia się miejscami dwie swoje figury stojące obok siebie. Nie da się zamienić króla, postawić piona na skraju ani zostawić kogoś w szachu. Czat donosi, więc przez dwa pytania trzeba go zagadać (9 s na odpowiedź; brak odpowiedzi liczy się jak zła). Jak nie zapomni, po następnym ruchu Oskara odwraca jego uwagę i zamienia dwie jego figury, jedną z trzech najbardziej bolesnych zamian, ale nigdy tak, żeby od razu dać mata.
- Nagroda za pierwszą wygraną: paczka kart do aplikacji „Twoja Talia” i 100 zł.
- Partię widać oczami Oskara (`planGry` w `szachista.js`): siedzi prosto i ma przed sobą przeciwnika i planszę, a gdy zaczyna wybierać ruch, nachyla się. Prawa gałka albo mysz przy krawędzi ekranu obraca głowę, Y albo C pochyla go nad planszą.
- Siła przeciwnika to `ELO` w `szachy.js`, w skali chess.com. Od 30.12.2026 wynosi 500, a po piwie 300 (decyzja Tadeusza: 700 było za trudne, 300 za łatwe). Przegrane jej nie zmieniają. Przeocza też maty w jednym ruchu i szybciej się poddaje.
- **Partia na poważnie** (życzenie Tadeusza z 30.12.2026): „Zagraj na poważnie” przed nową partią i przy rewanżu. On pyta, jak bardzo, a odpowiedź ustala siłę (`NA_POWAZNIE`): 800, 1000, 1400 albo tryb pro, 2000. Elo stoi na każdym przycisku, także przy zwykłej partii, piwie i rewanżu. Poziom siedzi w zapisie (`powaga`), działa do końca tej jednej partii i ma pierwszeństwo przed piwem. Rozmowa `POWAZNIE` jest na razie na samych napisach.
- Gdy da się oszukać, u góry świeci karta „Możesz podmienić figury” z klawiszem (`ekran.okazja`). Gdy on nie patrzy, figury do zamiany są podświetlone, a miasto i on zwalniają do `WOLNO` (0,3), więc na wybór jest ok. pół minuty. Zwalnia pole `tempo` w `Scena`; kamera, ręka i wybieranie Oskara idą normalnie.
- Czarne figury mają barwę ciemnego orzecha i jaśniejszy skraj (`HEBAN`, `SKRAJ` w `plansza.js`), bo lakier z modelu zlewał się w czarną plamę.
- **Głosy** (wybór Tadeusza z 29.12.2026, ElevenLabs, eleven_v4): Tentacion X to Dawid, Jonasz Jakub, Oskar Wiktor. Nagrane jest 75 kwestii sprzed partii i po niej (`glosy/szachista/`, spis w `src/misje/nagrania.js`). Rozmowy w trakcie partii, po piwie i przy zamianie figur (`gadka.js`) idą na napisach do odnowienia kredytów 25.01.2027. Nazwa pliku to skrót treści: po zmianie tekstu uruchom `node scripts/szachista-nagrania.mjs` i nagraj to, co wypisze `npm run test:szachy`. Każda misja na `Scena` dostaje głos, gdy ustawi `this.nagr` (`Kwestie`).

### Kod

| Plik | Co robi |
|---|---|
| `src/misje/szachista.js` | Prowadzi misję: scenariusz, partia, widok z oczu Oskara. |
| `src/misje/scena.js`, `misje.js` | Wspólna podstawa: rozmowy z wyborem, kamera, wejście, zapis, lista misji. |
| `src/misje/kolega.js` | Jonasz: stoi przy iglicy, woła, patrzy, cieszy się po wygranej. |
| `src/misje/szachy.js`, `bot-watek.js` | Zasady i przeciwnik, bez three.js. Bot liczy w osobnym wątku. |
| `src/misje/otwarcia.js` | Spis otwarć, generowany przez `scripts/szachy-otwarcia.mjs`. |
| `src/misje/miejsce.js` | Gdzie kto siedzi, które krawędzie są zajęte, ławka. Wspólne dla danych miasta, kolizji i obrazu. |
| `src/misje/postac.js` | Postać w scenie: siad po turecku i machanie liczone na żywo, ręka sięga do wybranej figury. |
| `src/misje/plansza.js` | Szachownica, figury, znaki na polach, wskazywanie myszą. |
| `src/misje/kwestie.js` | Wszystkie teksty. Numery: 01–49 i 70–79 szachista, 80–105 Jonasz, 110–117 odpowiedzi do wyboru, 118–141 rada i piwo Jonasza, 142–157 piwo z szachistą, 158 podpowiedź Jonasza o oszukiwaniu. |
| `src/misje/gadka.js`, `gadanie.js` | Rozmowa w trakcie partii: teksty (50–61 i od 200) i to, kiedy co pada oraz nastrój przeciwnika. Bez three.js. |
| `src/misje/stream.js` | Telefon oparty o termos: model i ekran rysowany na płótnie. |
| `src/misje/czat.js` | Czat widzów: teksty, pseudonimy i to, na co reagują. Bez three.js. |
| `src/misje/oszustwo.js` | Oszukiwanie: sposoby, pytania i odpowiedzi (kwestie od 500). Zamianę liczy `Partia.zamien` w `szachy.js`, w zapisie to wpis `=f3f2`. |
| `src/misje/piwo.js` | Puszki i łyk: model rysowany w kodzie, etykieta zmyślonego browaru. |
| `src/ui/misja.js`, `misja.css` | Napisy, wybór odpowiedzi, podpowiedzi klawiszy. |
| `scripts/szachy-test.mjs` | `npm run test:szachy` |

W trakcie sceny `controls.scena` dostaje klawisze i mysz, a `main.js` nie rusza ciałem ani kamerą gracza. Zajęte krawędzie zdejmuje `Skater.zajmij(test)`; zwrócona funkcja oddaje je z powrotem.

### Siła przeciwnika

Silnik ocenia każdy ruch osobno (najlepsza odpowiedź i wszystkie wymiany), a `jakCzlowiek()` gubi część tego, co widać: `uwaga` to udział zauważonych zagrożeń, `szum` to niepewność oceny. Sam silnik z opcją `analysis` podaje dokładną ocenę tylko najlepszego ruchu, dlatego liczymy wprost przez `negamax`. Pierwsze ruchy pochodzą ze spisu `otwarcia.js` (co grają ludzie o rankingu 1000–1400 na Lichess).

Poniżej 325 punkty w `SILA` są dobrane, nie zmierzone. Próba z 30.12.2026 (11 partii bota z botem): gracz o sile 325 zdobywa z nim ok. 70% punktów, a o sile 500 ok. 80%.

Punkt 1400 (`uwaga` 1, `szum` 0) zmierzyliśmy 30.12.2026 tylko botem przeciw ustawieniu 1340: 54% punktów w 108 partiach, czyli ok. 1370 (błąd ok. ±35, a całej skali ±100).

Tryb pro (od 1700) liczy GarboChess-JS (`silnik-pro.js`), bo pierwszy silnik kończy się na 1400. Siłę ustala liczba przejrzanych pozycji (`pozycji()`), a nie czas, więc komputer gracza nic nie zmienia. Pomiar z 30.12.2026 przez Stockfisha 19 z ograniczoną siłą (`UCI_Elo`, tylko do pomiaru): ustawienie 1340 zdobywa 45% z 1420 (40 partii), 4000 pozycji 37%, a 8000 pozycji 55% z 1920 (po 50 partii). 2000 na chess.com to według przelicznika ok. 500 punktów Lichess więcej niż ustawienie 1340, stąd 6000 pozycji. Dokładność ±150.

Pomiar z 28.12.2026: mecze po 60 partii z Maia3 5M, modelem, który gra jak człowiek o podanym rankingu Lichess. Sam model sprawdziliśmy na 7 tysiącach pozycji z prawdziwych partii: jego błędy zgadzają się z błędami ludzi o tym rankingu.

| Ustawienie | Wynik | Lichess | chess.com |
|---|---|---|---|
| pierwsza wersja bota | 10% z Maią 600 | około 220 | poniżej skali |
| `uwaga` 0,75, `szum` 50 | 34% z Maią 1000 | około 920 | około 325 |
| `uwaga` 0,88, `szum` 37,5 | 42% z Maią 1200, czarnymi, 180 partii | około 1180 | około 670 |
| `uwaga` 1, `szum` 12 | 74% z Maią 1500 | około 1680 | około 1340 |

Przelicznik: chess.com 815 to około 1290 na Lichess, 995 to około 1425 ([chessiro.com](https://chessiro.com/chess-rating-converter)), niżej ta sama prosta. Dokładność całości to około ±100 punktów. Maia3 służyła tylko do pomiaru i nie ma jej w grze ani w repozytorium, bo kod jest na AGPL-3.0.

Po piwie i w nastrojach używamy tej samej skali, między punktami prosta. Pomiar tych ustawień (bot czarnymi, 28.12.2026):

| Ustawienie | Wynik | chess.com |
|---|---|---|
| 400 | 43% z Maią 1000, 60 partii | około 410 |
| 500 | 44% z Maią 1000, 240 partii | około 420 |
| 600 | 51% z Maią 1100, 60 partii | około 620 |
| 800 | 48% z Maią 1300, 60 partii | około 860 |

### Źródła

- Telefon: ten sam model, którego używają przechodnie (Ole Gunnar Isager, CC BY, `docs/modele.md`). Termos i ekran są rysowane w kodzie.
- Puszka piwa: rysowana w `piwo.js`. Gotowe modele na wolnej licencji były tylko w serwisach z kontem (Sketchfab, CGTrader), a prosty walec z etykietą i tak trzeba by przemalować na zmyślony browar.
- Zasady szachów: [chess.js](https://github.com/jhlywa/chess.js) 1.4.0, Jeff Hlywa, BSD-2-Clause.
- Przeciwnik: ocena ruchów z [js-chess-engine](https://github.com/josefjadrny/js-chess-engine) 2.4.6, Josef Jadrný, MIT. Stockfish odpadł: licencja GPL i dużo za silny. Treść obu licencji: `docs/licencje/szachy.txt`.
- Tryb pro: [GarboChess-JS](https://github.com/glinscott/Garbochess-JS), Gary Linscott, BSD-3-Clause; zmiany są opisane na początku `silnik-pro.js`. Lozza odpadła, bo ma nieformalną licencję i dużą sieć, a gra o wiele mocniej, niż trzeba.
- Otwarcia: 20 tysięcy partii z Lichess ([Chess Game Dataset](https://github.com/rfordatascience/tidytuesday/tree/main/data/2024/2024-10-01), dane Lichess CC0), plik `chess.csv`.
- Szachownica i figury: [Chess Set](https://polyhaven.com/a/chess_set), Poly Haven, CC0. Przeróbka (mniej trójkątów, tekstury webp): `scripts/modele/szachy.mjs` i `szachy.py`.
- Postać: osoba B08 (okulary, słuchawki na kablu, czarna koszulka) z postaci miasta (`docs/ludzie.md`), w `STALI` jako `szachista`, i A13 (Jonasz) jako `kolega`, więc nie pojawiają się w tłumie. Twarze są wymyślone.

## 2. Zepsuta Łata (misja poboczna)

Na parkingu przed Pałacem Młodzieży Rysiek trzyma pęknięty wąż i woła o pomoc (na desce „Ej, ty na desce…”, pieszo inaczej). Na minimapie i w Mapach ma pomarańczowy znak zapytania, dopóki misja czeka. Po rozmowie na obu mapach widać drogę do okolicy sklepu (`OKOLICA` w `miejsce.js`), a nie do drzwi; kto już w sklepie był, tego droga prowadzi pod drzwi, a z częścią do Ryśka. Skrót: `?misja=auto` albo menu, zakładka Miasto. Zaliczoną można tam zacząć od nowa, ale nagrodę dostaje się raz.

1. **Rozmowa.** Gracz wybiera pytania. Rysiek opisuje część po swojemu; cechy (śruby, gniazdko, kolanko, rureczka, materiał) losują się przy każdym podejściu i trafiają na żółtą kartkę.
2. **Sklep AUTO-GRAT** przy Świętokrzyskiej (`landmarks/autograt.js`, ok. 200 m). Zbyszek wpuszcza do magazynu: 43 pudła do otwarcia. Właściwy króciec jest zawsze między 10. a 16. sprawdzonym pudłem, niezależnie od kolejności, wcześniej trafiają się bardzo podobne. Zły odrzuca Zbyszek i mówi, co się nie zgadza. Część idzie na zeszyt Ryśka, gracz nic nie płaci.
3. **Naprawa.** Do 17 kroków w silniku: odkręcanie i przytrzymanie, wyjmowanie, dokręcanie z puszczeniem na zielonym polu, dolanie płynu. Polecenia są niejasne, X (Z na klawiaturze) prosi o jaśniejsze. Chwycenie złej rzeczy kosztuje 10 s.
4. **Koniec.** 150 zł (`portfel.raz('misja-auto')`) i Heniek w Kontaktach telefonu (`src/gracz/kontakty.js`). Po ośmiu minutach auto się poddaje, nie ma nagrody, a rozmowa z Ryśkiem zaczyna próbę od nowa z inną częścią. Zegar stoi w rozmowach, menu i mapach.

Od słów Oskara coś zależy (`skutek` w `kwestie.js`): kto od razu powie, że jest od Ryśka, znajdzie część o 4 pudła wcześniej, a kto nazwie magazyn bajzlem, o 3 później. Prośba „po kolei i powoli” daje jaśniejsze polecenia przez pierwsze pięć kroków, a „to nie moja wina” zmniejsza karę za pomyłkę z 10 do 5 s.

Pliki w `src/misje/auto/`: `auto.js` (przebieg), `zagadka.js` (losowanie, kroki, czasy), `kwestie.js` (teksty), `miejsce.js` (położenie), `widok.js` (auto i Rysiek na ulicy), `maska.js` (maska otwarta z gotowego modelu auta), `silnik.js` i `modele.js` (komora silnika), `sklep.js` (wnętrze jako osobna scena). Wskaźniki: `src/ui/misja-auto.js`. Test: `npm run test:auto`.

Sprawdzone gotowe rozwiązania: wolnego modelu silnika rozłożonego na części ani gotowej gry w naprawianie na wolnej licencji nie znalazłem, dlatego silnik jest z naszych klocków. Gotowe są auto (model z gry), wyposażenie sklepu i tekstury (Poly Haven, CC0; `docs/modele.md`). Głosów jeszcze nie ma, są napisy.

## 3. Trzy kubki (misja poboczna)

Na środku Patelni Waldek ogrywa ludzi w trzy kubki, a Sylwek udaje obcego i mu pomaga. Na mapach stoi tam znak zapytania. Skrót: `?misja=kubki` albo menu, zakładka Miasto.

1. **Rozmowa.** Basia z Krakowa właśnie przegrała 200 zł. Od słów Oskara zależy gra (`skutek` w `kwestie.js`): udawanie naiwnego daje o 0,4 s więcej na złapanie, ostrzeżenie ludzi przyspiesza Waldka, ale po fałszywym alarmie tłum odzyskuje stawkę, a rozmowa z Basią sprawia, że szturcha Oskara (drżenie pada i napis), gdy coś zobaczy. Po każdej wpadce można to zmienić.
2. **Kolejki.** Stawka 10, 20 albo 50 zł z portfela, trafienie płaci podwójnie. Bez pieniędzy gra się za Basię. Pierwsza kolejka jest uczciwa, potem Waldek zwykle oszukuje, a po stracie 60 zł zawsze (`oszukuje()`), więc nie da się na nim zarabiać bez końca.
3. **Trzy oszustwa** (`OSZUSTWA`), po jednym na każdą wpadkę: kulka wychodzi tyłem kubka do dłoni; dwa kubki się przechylają i kulka przeskakuje (kto to śledzi, może też po prostu wskazać dobry kubek); Sylwek krzyczy i głowa Oskara sama się odwraca, trzeba przytrzymać A albo spację. X albo Z to „Mam cię!”, okno trwa około 1,8 s. Fałszywy alarm kosztuje stawkę.
4. **Finał.** Po trzeciej wpadce gracz wybiera: brawa dla „magika” (100 zł, Waldek zostaje i gra uczciwie na rekord, seria pięciu trafień daje raz 50 zł) albo straż miejska (150 zł, Waldek i Sylwek uciekają na stałe). W obu przypadkach karta „Cwaniak z Pragi”.

Pliki w `src/misje/kubki/`: `kubki.js` (przebieg), `zasady.js` (rozdania, oszustwa, bez three.js), `stolik.js` (siatki, dłonie Waldka), `kwestie.js` (teksty), `miejsce.js` (położenie). Osoby są w `STALI`: `waldek`, `sylwek`, `basia`, `widz1`–`widz3`. Patelnia leży na y = −4, dlatego `Scena` ma pole `poziom`. Test: `npm run test:kubki`. Głosów jeszcze nie ma, są napisy.

Sprawdzone gotowe rozwiązania: otwarte projekty gry w kubki to małe gry 2D (np. [SwapCups](https://github.com/lobreen/SwapCups-Python)) albo płatne szablony, bez oszukiwania i bez 3D, a samo tasowanie to kilkanaście linii. Dlatego zasady, kubki i stolik są nasze, a ludzie, rozmowy, portfel i karty pochodzą z gry.

## 4. Randka w ciemno (misja poboczna)

Znajomy Oskara, Gracjan (27 lat, programista w korpo), pisze SMS-a: jest spóźniony na randkę z Łucją (26) w śniadaniowni „Baked” i nic nie ogarnia. Oskar siada w ogródku dwa stoliki dalej i podpowiada mu przez słuchawkę. Skrót: `?misja=randka` albo menu, zakładka Miasto. Na minimapie i w Mapach jest znak zapytania na Żurawiej. SMS wpada do aplikacji „Wiadomości” w telefonie po około 40 s gry, gdziekolwiek jest gracz (z linku i z menu od razu). Odpowiada się tam, a ostatnia odpowiedź („Zaczynamy”) zaczyna randkę: ekran ciemnieje i Oskar siedzi już w ogródku. Do 18 m od Baked rozmowę otwiera też E (B na padzie). `sms` w zapisie misji mówi, gdzie rozmowa stanęła.

**Drzewko** (`drzewko.js`) powstało razem z Tadeuszem: każda odpowiedź prowadzi gdzie indziej, w jednej randce jest około 30 pytań. Teksty zmieniaj tylko tam. `G:` Gracjan, `P:` Łucja, `K:` kelner, `S:` Oskar, `B:` Magda, `*` opis, `?flaga:` kwestia tylko wtedy, gdy coś wcześniej padło; `r` i `p` zmieniają paski, `ryz` to próg, od którego mocny tekst siada, `auto` dzieje się, gdy minie czas.

1. **Rizz i Przypał.** Dwa paski od 0 do 100. Dobra randka to Rizz od 80 i Przypał do 50. Przypał 100 kończy randkę. Gra nie pokazuje progów ani szans, bo wynik ma być zagadką (życzenie Tadeusza): 🔥 znaczy tylko, że tekst jest mocny.
2. **Czas.** Na podpowiedź jest 10 s, w gorących chwilach 4–6 s. Kto nie zdąży, temu Gracjan sam robi przypał. LB, RB, RT albo 1, 2, 3; Y (C) przybliża twarz Łucji.
3. **Telefon.** Gracjan wyciąga pod stołem Geminiego. X (Z) to „Stary, schowaj ten telefon”: do 1,7 s zdąży, do 3,2 s prawie.
4. **Kelner.** Po piątym pytaniu podchodzi do Oskara. Trzeba coś zamówić, bo inaczej wyprasza i misja jest przegrana. W tym czasie Oskar nie słyszy Gracjana.
5. **Zakończenia:** sześć. Wygrana to „grasz już do pustej bramki”, SMS po dziesięciu minutach, 150 zł, karta „Tinderówa” i Gracjan w Kontaktach (raz). Po przegranej można grać od nowa.

Randka jest zawsze w dzień (umówili się na dziesiątą), a po niej wraca pora gracza (`pora(null)`).

Pliki w `src/misje/randka/`: `drzewko.js` (teksty), `zasady.js` (co robi wybór, bez DOM), `rezyseria.js` (kto co robi przy kwestii `KWESTIE`, w miejscu drzewka `WEJDZ` i po wyborze `WYBOR`), `pozy.js` (nastroje i krótkie czynności nakładane na pozę: łyk, kęs, śmiech, telefon), `aktorzy.js` (`Aktor` chodzi, siada i gra czynności, `Stol` prowadzi filiżanki, talerze i telefony), `mina.js` (uśmiech, brwi), `miejsce.js` (osie lokalu, stoliki, trasy), `randka.js` (przebieg i kamera). Ekran: `src/ui/misja-randka.js`. Lokal: `src/landmarks/baked.js` i `decor/baked.js`. Test: `npm run test:randka` (także wzorce w `KWESTIE`: po zmianie tekstu może się okazać, że ruch stracił swoją kwestię).

Osoby są w `STALI`: `gracjan`, `lucja` (A03), `kelner`, `magda`, `piekarz`, `piekarka`. Lokal stoi przy Żurawiej 32/34, bo prawdziwy Baken (Żurawia 6/12) leży poza mapą; wystrój jest wymyślony, na podstawie opisu w prasie (otwarta kuchnia, obsługa w białych koszulkach).

Sprawdzone gotowe rozwiązania: silniki dialogów (ink, YarnBound) dawałyby to samo co jeden plik z drzewkiem, a doszłaby biblioteka; TalkingHead (mimika) wymaga postaci z kształtami twarzy, których nasze nie mają. Krzesło, tablica, filiżanki, croissanty, ciasto i rośliny to gotowe modele Poly Haven (`docs/modele.md`).

**Głosy** (wybór Tadeusza z 29.12.2026, ElevenLabs, model eleven_v4): Gracjan to Igor, Łucja Kinga, kelner Matt, Oskar Wiktor, a Magdę (pięć kwestii) czyta Nikola. Nagrania leżą w `glosy/randka/`, a `do-nagrania.json` obok ma dla każdej kwestii tekst do syntezatora ze wskazówkami, `opis.json` długości i uwagi. Odtwarza je `src/audio/kwestie.js` (wspólne dla misji): nazwa pliku to skrót treści (`nazwa()`), więc po zmianie tekstu w `drzewko.js` kwestia idzie na samych napisach, a `npm run test:randka` wypisze, co nagrać od nowa. Usta idą z głośnością nagrania (`Postac.nagranie`), przechodnie cichną (`mixer.scena()`), SMS-y i opisy nie mają głosu. Następna misja: własny `import.meta.glob` jak w `randka/nagrania.js`, potem `gotuj()`, `czekaj()`, `graj()` i `cicho()`.

## 5. Nagraj mi to (misja poboczna)

Na placu przed Pałacem (x 64, z -42) Radek szuka operatora. Ikona kamery na minimapie i w Mapach, skrót `?misja=film` albo menu, zakładka Miasto. Oskar jedzie za Radkiem na desce z kamerą „Sonia VX-1000” w ręku (zmyślony odpowiednik kamery z filmów na desce) i nagrywa trzy ujęcia, a potem razem oglądają **prawdziwe nagranie** z gry.

1. **Rozmowa.** Od wyborów zależy film: na ostro (trudniejsze triki, szybciej, Radek może się przewrócić) albo spokojnie, z bliska albo szeroko (inna idealna wielkość w kadrze).
2. **Ujęcia** (`miejsce.js`): murek, linia przez plac, dwie ławy. Po każdym karta z oceną i decyzja: dalej, powtórka albo ściema, że wyszło super. Przyznanie się do słabego ujęcia daje przy powtórce łatwiejsze celowanie i Radka, który wcześniej czeka. Ściema wychodzi na premierze. Zostaje lepsza wersja ujęcia.
3. **Premiera.** Tytuł wybiera gracz (pasuje albo nie do rodzaju jazdy), leci film, rosną wyświetlenia, pojawiają się komentarze zależne od wad nagrania. Zapłata 5–80 zł, zwykle ok. 40 (`wyplata.js`; 30.12 Tadeusz: wcześniej było za dużo kasy i wyświetleń). Misję można powtarzać, wtedy dopłata jest tylko za lepszy film. Nagranie można zapisać na dysk.
   - **Montaż** (`montaz.js`): z nagrań zostają same triki, a na końcu najlepszy moment leci jeszcze raz w tempie 0,4. Gleba Radka wygrywa z każdym trikiem. Cięcia puszcza `naStol()`, `ciecie()` i `grajCiecie()` w `src/ui/film.js`.
   - **Muzyka** (`muzyka.js`): punk, spokojny bit albo sama deska, do wyboru po tytule. Pasująca do stylu jazdy daje więcej wyświetleń, niepasująca mniej (`MUZYKA` w `wyplata.js`).
   - **Petarda**: trik sfilmowany na co najmniej 0,86 (`PETARDA` w `ocena.js`) daje 5% wyświetleń, najwyżej za osiem trików.
   - **Powtarzanie**: po zaliczeniu misji proste triki na płaskim losują się na nowo (`odmien()` w `miejsce.js`), triki na przeszkodach zostają.

### Seria kolejnych nagrań

Po filmie Radka otwiera się dziesięć zleceń, jedno po drugim: Hania, Korba, Tobiasz, Lena, pan Henryk, Mela, Nikodem, Iza, Tymon i Drut. Skrót `?misja=nagranie&nr=1…10`. O następnej osobie pisze Radek w Wiadomościach, a na mapach widać zawsze tylko jedną. Każde zlecenie ma inny warunek (`warunek` i pola obok w `seria/zlecenia.js`): same nogi, ślizg od początku do końca, dwie próby o złotej godzinie, noc, zbliżenie z daleka, szybka linia z glebą, a w finale trzy próby.

- `seria/miejsca.js` – `LINIE`: miejsce, droga i triki w wersji spokojnej i ostrej oraz `bok`, po którym jedzie kamera. `seria/zlecenia.js` – kto, gdzie, warunki i teksty. `seria/seria.js` – dziedziczy po `Film` i zmienia tylko kolejność, zapis (`nagrania`) i warunki.
- Nowe style kadru w `STYLE` (`ocena.js`): `nogi` i `zdaleka`.
- Zapłata (`honorarium()` w `wyplata.js`): 5–60 zł, zwykle 16–35, i zwykle kilkaset wyświetleń. Poprawiony film płaci tylko różnicę. Do rankingu dochodzi 8–17 punktów za zlecenie, raz.
- Nowe zlecenie = wpis w `LINIE` i `ZLECENIA`, osoba w `STALI` i `Z_MISJI`, potem `npm run test:film`: sprawdza każdą linię przy 60 i 37 klatkach, przejazd operatora, wolne miejsca, kolejność i teksty.
- Gotowego systemu zleceń z filmowaniem na desce nie ma na otwartej licencji, więc seria korzysta z naszej mechaniki opisanej niżej.

### Filmowanie: jak zrobić kolejne zadanie

Mechanika jest wspólna i nie zna tej misji:

- `filmowanie.js` – `const F = new Filmowanie(g, aktor, ekran)`, potem `F.start({ trasa, styl: 'blisko' | 'szeroko', bok, pomoc, czeka, nazwa, opis, naKoniec })`, a co klatkę `F.krok(dt)` w `krok()` misji i `F.po(plotno)` w `po()`. Gracza stawia na desce, odlicza, nagrywa, kończy i woła `naKoniec({ powod, ocena, triki, nagrane, wada, slad, czas, klip })`. `powod`: `gotowe`, `gleba` (gracza), `jego gleba`, `zgubiony`, `przerwane`. `klip` to obietnica `{ url, typ, czas }` albo null. Sterowanie i kamerę oddaje sesja deski przez `skate.film`.
- `aktor.js` + `pilot.js` – filmowany skater: druga deska na tej samej fizyce co gracz. Nowe zadanie to zwykle tylko nowa trasa: `{ droga: [[x, z], …], tempo, triki: [{ s, co, … }] }` (opis pól w `pilot.js`). Kogoś innego można filmować, dając obiekt z tymi samymi polami: `cel, droga, metr, trwa, zaraz, koniec, gleba, ustaw(), jedz(), krok(), schowaj()`.
- `ocena.js` – ocena kadru bez three.js: środek, wielkość, drżenie, zasłonięcie i triki. `operator.js` – jazda i celowanie z lekką pomocą, też bez three.js.
- `tasma.js` – obraz jak z kamery MiniDV: 4:3, rybie oko, winieta, przeplot, rozmyty kolor, ziarno w nocy. Bierze wycinek klatki gry i rysuje go własnym małym shaderem na płótnie, które widać w wizjerze i które trafia do filmu. Wzór rybiego oka jest też w `soczewka()` w `ocena.js`; oba trzeba zmieniać razem, bo ocena liczy skatera tam, gdzie widać go na filmie.
- `ostrosc()` w `filmowanie.js` – w trakcie ujęcia gra liczy obraz tylko tak dokładnie, żeby w wizjerze było ok. 800 linii, bo taśma ma i tak 576. Po ujęciu wraca pełna rozdzielczość (`ostrosc()` w `main.js`).
- `nagranie.js` – obraz z taśmy i dźwięk miasta do `MediaRecorder`. `src/ui/film.js` – wizjer i kino. `kamera-model.js` – kamera stojąca obok deski Radka.

Po każdej zmianie trasy, oceny albo celowania: `npm run test:film` (z `-- -v` wyniki każdego przejazdu). Test jeździ prawdziwą fizyką i sprawdza, że skater nie spada, kamerzysta nie wpada na przeszkody i że bierny, przeciętny i dobry gracz dostają wyraźnie różne oceny.

Sterowanie na padzie: lewa gałka skręca i zmienia tempo (puszczona trzyma tempo skatera), prawa celuje, LT i RT to zbliżenie, RB wraca do skatera, X skok, Y przerywa. Klawiatura: WASD, mysz albo strzałki, Q i E, F, spacja, B.

### Szukanie gotowych rozwiązań

- **Kadrowanie**: Composer z Unity Cinemachine (martwa strefa w środku, miękka przy brzegu) działa tylko w Unity, więc jest z niego sam pomysł, a kod własny. `camera-controls` (MIT) steruje kamerą, ale nie ocenia kadru.
- **Nagrywanie**: `canvas-record` (MIT) i `mp4-muxer` (MIT) kodują film przez WebCodecs. Niepotrzebne, bo `MediaRecorder` w przeglądarce sam zapisuje film z dźwiękiem, a w Safari od razu w MP4.
- **Muzyka**: Tone.js (MIT) ma sekwencer i syntezatory, ale do dwóch krótkich pętli wystarcza kilkadziesiąt linii Web Audio bez nowej biblioteki. Nagrań piosenek nie dodajemy.

## 6. Statysta (misja poboczna)

Na placu Defilad, przy skośnej ławie, Kordian Klaps kręci film o rozstaniu i bierze Oskara z ulicy na statystę. Zagadnięcie E albo B na padzie, skrót `?misja=statysta` albo menu, zakładka Miasto. Na minimapie i w Mapach jest znak zapytania, dopóki misja czeka. Co ujęcie reżyser wymyśla coś głupszego, a przed każdym gracz wybiera, co powie Oskar, i od tego zależy trudność i zapłata.

| Ujęcie | Co trzeba zrobić | Co zmienia wybór |
|---|---|---|
| Przechodzień | wejść w kadr na słowo „kaloryfer”, minąć krzyżyk z taśmy, gdy Liliana odchodzi, i zniknąć za Brunonem | luźniejsze okna |
| Przechodzień, który czuje | stanąć na krzyżyku i zrobić minę, którą woła reżyser (A, B, X, Y) | 3 albo 4 miny |
| Smutek na kołach (deska) | trik w kadrze | dowolny trik albo flip |
| Gołąb | w kucki wydziobać okruszki i zamierać, gdy Liliana patrzy | co drugi okruszek albo wszystkie |
| Balet (deska) | sekwencja po kolei: ślizg i trik, flip i manual albo ślizg, flip i obrót | która sekwencja |
| Kartony (deska) | wyskok i zderzenie ze stosem kartonów | ollie albo flip |

Pieszo gra się z kamery filmowej, a pasek taśmy na dole pokazuje, kiedy co zrobić. Na desce jeździ się zwykłym sterowaniem, a po udanym ujęciu widać je z kamery filmowej. Nieudane ujęcie to „STOP!” i od razu następne, przegrać się nie da. Na końcu gracz wybiera tytuł i ogląda premierę z własnych ujęć. Nagroda raz: 60 do 180 zł i karta „Statysta”. Postęp zapisuje się po każdym ujęciu.

Pliki w `src/misje/statysta/`: `statysta.js` (przebieg), `scenariusz.js` (zasady ujęć, bez three.js), `kwestie.js` (teksty), `miejsce.js` (plan w osiach ławy), `plan.js` (ekipa i sprzęt), `nagranie.js` (nagranie i odtwarzanie póz), `pozy.js`; ekran w `src/ui/misja-statysta.js`. Test: `npm run test:statysta`.

- `nagranie.js` zapisuje pozy, miny i deskę klatka po klatce, więc da się użyć go w innych misjach z powtórką.
- Przy minie kamera filmowa robi zbliżenie na twarz (`TWARZ`), a twarz układa `MINA` (kąciki ust, brwi, czoło, jedna brew i otwarcie ust). O złotej godzinie i nocą obraz filmu jest jaśniejszy (`JASNIEJ`).
- Rzecz w dłoni postaci: `Postac.wDloni()` z położeniem względem kości dłoni i palcami `chwyt`; uchwyt megafonu i poza reżysera są w `pozy.js`.
- Przed kartonami jest krawężnik 5,5 cm. `polozKlin()` kładzie na nim klin ze sklejki, który działa tylko w czasie ujęć na desce.
- Osoby `klaps`, `jagoda`, `bruno`, `liliana` i `filmowiec` w `STALI` nie chodzą w tłumie. Głosów jeszcze nie ma, są napisy.
- Nocne światło planu: `BLASK` w `miejsce.js`, dopisywane do `floodSpots` (mapa lamp liczona z góry, bez kosztu w klatce).
- Scenografia: `scenografia.js` (ściana „mieszkania”, kaloryfer, namiot, wóz, podgląd reżysera z prawdziwym obrazem z kamery), miejsca i kolizje w `miejsce.js`. Niczego nie stawiaj na torze przejścia (v 0–3,2) ani na rozbiegu deski.
- Ruch aktorów w kwestii podają pola `b`, `l` i `mina` w `FILM` (`kwestie.js`): nagranie z `../nagrane.js` albo poza z `POZY` w `plan.js`. Reakcje po ujęciu: `Plan.reakcja('stop' | 'dobrze')`. Każda osoba z ekipy musi być w `STALI` i nie grać w innej misji (pilnuje `test:kebab`).
- Kamera, reflektor, stołek i megafon: `public/modele/plan.glb`, Poly Haven, CC0 (docs/modele.md).

## 7. Kebab o trzeciej w nocy (misja poboczna)

Szef budy Kebab Lessi (postać M166, stoi przy oknie od strony Alej) idzie „na pięć minut” po bułki, a Oskar przez noc od 22:00 do 4:00 stoi za ladą. Start: `?misja=kebab`, Menu → Miasto albo pytajnik na mapie. Test: `npm run test:kebab`.

- **Mechanika:** klient mówi zamówienie raz, słowa znikają, a kebaba składa się z pamięci: pieczywo, mięso (przytrzymaj A i puść na zielonym), warzywa, sos, na końcu deska, czyli podanie. X to „Co?” (powtarza inaczej), Y to „Czyli…” (klient poprawia jedną rzecz), B zdejmuje ostatnią rzecz, LB, RB i RT to odpowiedzi na zaczepki. Pytania zjadają cierpliwość.
- **Noc:** 13 klientów z puli 20. Kto po kim, liczy `noc()` w `zasady.js`. O pierwszej ktoś chce „to samo co tamten”, a ostatni klient, Zenek, „to co wcześniej”, czyli swoje zamówienie z 22:00.
- **Co zmieniają słowa Oskara:** „będę miły” daje dłuższą cierpliwość, „szybko” wyższe napiwki i mniej czasu, „odpowiem” jedną skuchę więcej; odpowiedzi klientom zmieniają ich cierpliwość i napiwek.
- **Nagroda:** 100 zł raz, napiwki zawsze i karta `kebab` (kto ją ma, dostaje paczkę). Trzy zepsute kebaby kończą zmianę; można wrócić do godziny, w której się skończyło. Po zaliczeniu zmianę można powtarzać dla napiwków.
- **Kod:** `src/misje/kebab/`: `miejsce.js` (osie budy, kolejka, drogi), `zasady.js`, `kwestie.js` (teksty; `sl` mówi, co z danej kwestii da się zrozumieć), `lada.js` (blat i składniki; buduje się po kawałku przez `Lada.zbuduj`), `material.js` (atlas i światło budy), `reka.js` (dłonie: siatka z kośćmi, pozy palców w `POZY`), `klient.js`, `kebab.js` (przebieg); wskaźniki `src/ui/misja-kebab.js`. Nowy klient = wpis w `KLIENCI`; osoby z numerem spoza M sprawdź, bo nie każda ma obrazy do wczytania w pojedynkę (np. D08 nie ma).
- **Gotowe rozwiązania:** gry o kebabach na GitHubie nie mają licencji albo są na GPL, więc nie wzięto z nich niczego. Modele jedzenia: `docs/modele.md`. Teksty czekają na zatwierdzenie, nagrań jeszcze nie ma.

## 8. Ostatnia małpka (misja poboczna, dawniej „Protest o nic”)

Zakazali sprzedaży alkoholu w całym mieście. Leszek w Pasażu Wiecha ma zgodę na zgromadzenie, bęben i transparent, ale protestujących jest z nim czterech. Oskar prowadzi pochód prawdziwych przechodniów przez Marszałkowską pod Pałac i dopisuje do transparentu cudze sprawy. Skrót: `?misja=protest` albo menu, zakładka Miasto.

Pomysł Tadeusza z 29.12.2026: im więcej postulatów, tym więcej ludzi przychodzi, ale gdy za bardzo się od siebie różnią, ludzie odchodzą.

1. **Grupy.** Każdy przechodzień należy do jednej z 14 grup (`TEMATY`), w jednej rozgrywce chodzi ich dziesięć. Pomruki nad głowami zdradzają, kto czego chce. Na sam zakaz przychodzi kilka osób.
2. **Postulaty.** Dopisuje się je na trzy sposoby: ktoś z tłumu rzuca pomysł (bez odpowiedzi Leszek dopisuje sam), zagadnięty przechodzień mówi, czego chce, albo stawia warunek pani Jolanta. Każdy postulat przyciąga swoją grupę, a długi transparent także ciekawskich. Ciekawscy bez swojego postulatu po chwili odchodzą.
3. **Spójność.** Spada przy sporach z listy `SPORY` (waga 1 albo 2, mocniej, gdy obie strony są liczne) i przy bardzo długim transparencie. Biała kreska na pasku pokazuje, dokąd zmierza. Poniżej `KLOTLIWIE` ludzie się wykruszają.
4. **Kłótnie.** Gdy obie strony sporu już idą, wybucha kłótnia i jest 10 s na decyzję: hasło godzące (łączy najwyżej dwie grupy, słabiej rozpala), skreślenie postulatu (grupa odchodzi) albo „Żeby było normalnie” (raz na marsz, godzi wszystkich, kosztuje zapał). Bez decyzji słabsza strona odchodzi cała.
5. **Okrzyki.** LB i RB wybierają hasło, RT krzyczy je w rytm bębna (na klawiaturze cyfry od razu krzyczą). Zapał ładuje „Kto nie skacze, ten kefir!” (Y albo C), które porywa sześć najbliższych osób i na chwilę ucisza kłótnie.
6. **Trasa.** Dwanaście osób zatrzymuje auta na Marszałkowskiej. Na placu stoi Komitet Świętego Spokoju pani Jolanty: po trzech pytaniach dołączy, ale tylko z „Ciszą po 20:00”.
7. **Finał.** Urzędnik liczy ludzi (potrzeba 30), Leszek czyta cały transparent. Przy spójności od `ZGODNIE` Oskar dostaje to, o co poprosi, więc zakaz może zniknąć. Skłóconemu pochodowi urzędnik podpisuje losowy postulat (`DAJE`).

Wybory przed marszem też działają: ton transparentu (`ton`) i zadanie Leszka (`dobosz`, `lagodzi`, `werbuje`).

Nagroda: 150 zł i karta „Protest o nic” za dotarcie, 50 zł premii za zniesienie zakazu, każda raz (`portfel.raz`). Stan misji jest pod nazwą `malpka`, więc kto przeszedł starą wersję, widzi ją znowu jako nową.

Pliki w `src/misje/protest/`: `hasla.js` (zasady bez three.js), `pochod.js` (kolumna ludzi; osoba w marszu ma pole `marsz` w `walkers.js`), `protest.js` (przebieg, kamera, dźwięk), `transparenty.js`, `kwestie.js` (teksty), `miejsce.js` (trasa). Wskaźniki: `src/ui/misja-protest.js`. Nowa grupa = wpis w `TEMATY`, jej spory w `SPORY` i odpowiedź urzędnika w `DAJE`. Test `npm run test:protest` przechodzi trasę pięcioma botami: rozsądny zbiera tłum, uparty (sam zakaz), zachłanny (dopisuje wszystko i nie godzi) i bierny go nie zbierają.

Gotowe rozwiązania: omijanie się ludzi w pochodzie to ORCA, które już jest w grze (`src/people/orca.js`), transparenty i ręce trzymających pochodzą z wiecu na Patelni, a megafon z Poly Haven. Bibliotek do symulacji grup i poglądów nie dokładaliśmy, bo cała zasada to jedna tabela sporów i dwa liczniki.

## 9. Brokuły na Zagrodzie (misja poboczna)

Skatepark Zagroda zajęły „brokuły” na Kukirinach. Domino, Dany i Majka wołają Oskara, on każe brokułom wypierdalać, a kończy się wyścigiem z Oliwierem 67km/h 9cm. Skrót: `?misja=wyscig` albo menu, zakładka Miasto. Wszyscy w misji mają po 18-19 lat.

Jazda:

1. **Gaz i hamulec** (RT, LT albo W, S). Na samym gazie ok. 45 km/h, na turbo 50.
2. **Poślizg** (B w zakręcie albo spacja) rzuca tył na bok i ładuje turbo w trzech stopniach, zależnie od długości. Turbo włącza X albo Shift.
3. **Tunel** 2-11 m za rywalem oraz przejazd tuż obok kogoś też ładują turbo.
4. **Chybotanie**: przy pełnej prędkości kierownica zaczyna latać. Trzeba odpuścić turbo albo prowadzić delikatnie, inaczej gleba.
5. **Buch** (Y albo Q): trochę turbo i chmura, w której ten z tyłu nic nie widzi i zwalnia, ale przez sekundę jedzie się jedną ręką. **Po trzecim** zaczyna się faza (8,5 s): falujący, podwójny obraz, uginające się domy, spóźniona kierownica, wielkie gołębie, ludzie z brokułami zamiast głów i trzech Oliwierów. Działanie zmienia się tylko w `BUCH` (`jazda.js`), obraz w `faza.js`. Nic nie miga szybciej niż raz na sekundę.
6. **Podskok** (A albo E) i rampa.

Trasa ma 1,24 km: Zagroda, plac przed Pałacem, Marszałkowska, budowa teatru i z powrotem do skateparku. Wszystko na niej jest wyreżyserowane w `ZDARZENIA` (`zdarzenia.js`): gołębie, biegacze, wycieczka, niesiona szyba, kurier z paczkami, rampa, turystka cofająca się do zdjęcia, auto wyjeżdżające tyłem, dostawczak pod prąd, taksówka, kartony, robotnicy, ulica z autami i widzowie na mecie. Czas zdarzenia liczy się od chwili, gdy dojedzie do niego gracz, więc każdy numer rozgrywa się tuż przed nim. Zwykłych przechodniów i aut na trasie wtedy nie ma. Ostatnie 210 m Oliwier jedzie w trybie sport.

Przegrana kosztuje 50 zł (`STAWKA`; kto ma mniej, oddaje to, co ma). Można od razu wziąć rewanż, a z każdą porażką Oliwier jest trochę słabszy. Nagroda: 200 albo 300 zł, zależnie od tego, jak Oskar rozmawiał, i legendarna karta „Kukirin” (zostaje na stole do końca partii, co rundę traci 2 siły).

**Widok** jest z oczu Oskara: kierownica, dłonie i licznik (`kierownica.js`), przy buchu e-papieros w dłoni. V albo prawa gałka (klik) przełącza na kamerę zza pleców.

**Fizyka** (`jazda.js`): model jednośladu. Osobny nacisk na przednie i tylne koło, siła opony z „magic formula”, w zakręt trzeba się najpierw położyć, hamowanie dociąża przód i ugina zawieszenie, a każda nawierzchnia (`PODLOZE`) ma swoją przyczepność, opór i nierówności. Gałka ustawia kąt poślizgu.

**Prędkość** widać w `ped()` i `oczyJazdy` (`wyscig.js`): kąt widzenia 64-100°, kamera schodzi niżej, brzegi kadru się rozmywają (`post.ped`, uniform `uPed` w `src/post.js`; środek i kierownica zostają ostre, zero = nic nie kosztuje), a liście i pył mijają głowę.

**Droga** (`oznaczenia.js`): strzałki sprayem co kilkanaście metrów (pomarańczowe przed zakrętem), pachołki, które da się przewrócić, tablice ze strzałkami, trasa na minimapie i strzałka z metrami na ekranie. Poza trasą gra pokazuje kierunek powrotu, a po chwili sama odstawia.

**Mini samouczek** (`samouczek.js`): przed pierwszym wyścigiem siedem prób, każda zalicza się po wykonaniu. Buch ma dwie: po pierwszym kamera patrzy wstecz i widać, jak Oliwier wjeżdża w chmurę (`pokaz.podglad`), a druga prowadzi przez fazę po trzecim. Menu albo Esc pomija całość, a wraca się do niego z pauzy. Nowa próba = wpis w `LEKCJE` i wejście w teście.

**Pauza:** `this.stop` działa tylko, gdy menu jest na ekranie, a dźwięk ucisza `Dzwiek.cisza()`. Karta dźwiękowa odrzuca NaN wyjątkiem i taki wyjątek w pauzie zatrzymywał kiedyś całą misję, czego nie widać w przeglądarce bez działającego dźwięku: przy testach włącz `sound.start()`.

**Piosenka** (`src/misje/muzyka.js`): przed startem gra proponuje film z YouTube (`PIOSENKA`). Gra tylko w widocznym oknie co najmniej 200 × 200 px; bez YouTube wyścig rusza normalnie. Inna misja może użyć tej samej klasy `Muzyka`.

**Dźwięki** (`dzwiek.js`): nagrania CC0 z `docs/dzwieki-wyscig.md`, składa je `scripts/wyscig/dzwieki.py`; silnik, wiatr i opony są syntezowane. Dzwonek (lewa gałka albo F) odsuwa pieszych.

Pliki w `src/misje/wyscig/`: `jazda.js` (fizyka i progi `J`), `rywal.js` (Oliwier, `R`), `trasa.js`, `zdarzenia.js`, `slupki.js`, `miejsce.js` (bez three.js), `wyscig.js` (przebieg), `widok.js`, `jezdziec.js`, `sprzet.js`, `pozy.js`, `faza.js`, `dzwiek.js`, `kwestie.js` (teksty). Wskaźniki: `src/ui/misja-wyscig.js`. Trasę liczy `node scripts/wyscig-trasa.mjs` z punktów w `punkty.js`. Test `npm run test:wyscig` jedzie całą trasę botami: dobrym, przeciętnym i nieuważnym.

Gotowe rozwiązania: silniki pojazdów (Rapier, cannon-es, Bullet) wymagałyby drugiej kopii miasta dla zderzeń, a otwarte wyścigi w three.js mają auta na płaskim torze, więc jazda jest własna i liczy zderzenia z `CollisionWorld`. Sprawdzone też: TreadJS (BSD-3) wymaga pomiarów opon samochodowych, więc wzięty jest sam wzór, a ProjectMOTO potrzebuje Rapiera i drugiej kopii miasta. Model hulajnogi, fryzura „na brokuła” i upadek pochodzą z tego, co już było w grze, a pomysł na obraz w fazie (klatka gry przerobiona w osobnym WebGL) z misji „Nagraj mi to”.

## 10. Człowiek-Ściana (misja poboczna)

Hotel „Mariola” (Centrum LIM), złota godzina. Start: `?misja=mariola` albo znak zapytania przed hotelem. BTN, parodia znanego wspinacza miejskiego, chce wejść po ścianie, a Oskar ma mu pomóc. Od pierwowzoru wzięte są tylko strój, sylwetka i fryzura, bez twarzy i bez nazwiska. Sposób wejścia jest umowny.

1. **Winda, czyli skradanka.** Recepcja, potem zaplecze i maszynownia. Klucz Janusza jest w kuchni, bezpieczniki w rozdzielni, szafa sterownicza na końcu hali. Uważny gracz potrzebuje 5-10 minut.
   - `skradanie.js` to zasady bez three.js: mapa kratek (`MAPA`), obchody, wzrok, słuch, światło (`jasnosc()`), kryjówki i progi `T`. Strażników jest trzech (Stefan, Mirek, Grzesiek) i Janusz. Widzą lepiej w świetle, w ciemności tylko tam, gdzie świeci latarka. Kto kogoś zauważy, melduje przez krótkofalówkę, a trójka dzieli się szukaniem według mapy prawdopodobieństwa: gdzie mógł dojść ten, kogo widzieli. Ktoś zostaje przy wyjściu, ktoś zagląda do kryjówek.
   - Wyjęcie bezpieczników gasi zaplecze na stałe: zostają lampy awaryjne i latarki z cieniami, a strażnicy zaczynają szukać. Janusz idzie po zapasowe bezpieczniki; kto zabrał je wcześniej, ma ciemność dłużej. Przy szafie Oskar świeci telefonem, a strażnicy cały czas chodzą.
   - Szafa: obracane kostki przewodów mają doprowadzić prąd do trzech gniazd i ominąć alarm (`winda.js`). Alarm sprowadza Janusza, a szafa wraca do początku. Kto go podejrzy z kryjówki, dostaje pewne kostki.
   - Po zepsuciu windy trzeba jeszcze wrócić do drzwi na hol. Wpadka kończy się rozmową z wymówką, a potem powrotem do ostatniego punktu.
   - `straznicy.js` to teksty: 24 rozmowy strażników, meldunki i zawołania. Rozmowy podpowiadają (gdzie jest klucz, gdzie bezpieczniki, kto czego pilnuje) i zmieniają się po zgaszeniu światła. Sceny i kolejka kwestii: `zakradanie.js`.
   - Ślady: `slad(co, x, z)` zapisuje zgubioną rzecz (zabrany klucz, puszka). Strażnik, który ją zobaczy, podchodzi, ogląda i zaczyna szukać. `nawyk` pamięta, w jakich kryjówkach (`RODZAJ`) już kogoś znaleziono, i tam zagląda najpierw. W pościgu jeden biegnie za graczem, a drugi odcina mu drogę. Po ciemku ktoś może zgasić latarkę i czekać (`zasadzka`).
   - Rozmowy (`straznicy.js`): 43 z opowieściami w odcinkach (`SERIE`, zawsze po kolei). Przerwana rozmowa wraca tam, gdzie się urwała.
   - Wygląd strażników: `straznik-ruch.js` (własny chód i gesty każdego, latarka w dłoni, krótkofalówka, zaglądanie do kryjówek, ciało i ręce Oskara z jego oczu). Snopy latarek i kurz rysuje `smugi.js` tą samą tablicą cieni, której używa światło na ścianach, więc zmieniaj `rzut()` i `material.js` razem.
   - Test `scripts/skradanie-test.mjs`: uważny bot przechodzi zawsze, biegnący nigdy.
2. **BTN i Zenon.** Gdy winda staje, BTN sam wchodzi na taras i dzwoni. Przekradania go za plecami ochroniarza nie ma (decyzja Tadeusza z 30 grudnia). Zenona przed wejściem można zagadać: kto trzy razy podejmie jego temat (`TEMATY`), temu Zenon pomaga w holu i w finale.
3. **Ściana, czyli mały symulator wspinania.** Pierwsze ujęcie jest z lornetki, potem kamera wisi parę metrów od BTN-a: krzyżak albo Q, E, R, F obraca widok, kliknięcie prawej gałki albo L wraca do lornetki. Najpierw wybór drogi: lewa po mokrej rynnie, środkowa wietrzna z ludźmi w oknach, prawa najspokojniejsza z dwoma gzymsami. Gracz prowadzi jedną kończynę na raz. Zdarzenia: poryw, gołąb na chwycie, gość otwierający okno, pan od okien na linach. Gzymsy zapisują postęp.
   - `sciana.js` opisuje bryły elewacji (`H.bryly`), a każdy chwyt to krawędź takiej bryły: ma długość, wysunięcie `d` i rodzaj (`TYPY`). Rysunek (`scianka.js`, klocki z `bryly.js`) bierze te same bryły, więc nie da się złapać powietrza; pilnuje tego test. Po zmianie `DROGI` układ losuje się od nowa: test musi przejść wszystkie trzy drogi.
   - `wspinaczka.js` (progi `W`): łapie się w dowolnym miejscu krawędzi, `odl` to odległość bioder od ściany (ciało obchodzi parapety), `przewis()` zabiera nogom ciężar, gdy dłonie są dalej od ściany niż stopy, a pionową krawędź trzyma się odciągiem. Dłoń nigdy nie jest głębiej niż kamień obok chwytu (`naScianie()` w `pozy.js`), a siłę każdej ręki pokazuje pasek przy sylwetce. Kwestii z polem `fab` (ważna rozmowa) uwagi Oskara nie przerywają.
   - `pokoje.js`: szesnaście prawdziwych pokoi za szybami (`POKOJE`: barwy, lampy, meble, kto co robi). Światło jest liczone raz, w wierzchołkach. Goście pożyczają wygląd z miasta jak tłum, a gdy BTN mija ich okno, odwracają się. Poza wspinaczką pokoje znikają i okna zakrywa jedna siatka.
4. **W hotelu.** Można pójść po uniform boya (`przebranie.js`): wtedy na dwunastym piętrze (`pietro.js`) zamiast Zenona chodzi kierownik, a goście proszą o przysługi. Kto nie zdąży znaleźć okna w 34 s, przeskakuje do BTN-a i przez 13 s trzyma go na gzymsie (`trzymanie.js`). Potem radiowęzeł (`gonitwa.js`, `G`).
5. **Ucieczka** zsypem albo windą i wózkiem przez pralnię (`wozek.js`, `V`) lub głównymi drzwiami, schowani w grupie siedmiorga dziennikarzy, którą steruje się plotkami (`prasa.js`, `PR`; pole `nauka` prowadzi pierwsze dwa kroki). Finał w tłumie przed hotelem: ludzie stoją w półkolu (`FINAL` w `miejsce.js`), za nimi radiowóz na sygnale (`radiowoz.js`).

Jeden zegar łączy całość: ktoś z ulicy dzwoni po policję, a czas jej przyjazdu (`zegar.js`, `ILE`) zależy od windy, recepcji, rozmowy z Zenonem i wpadek. `przewaga` ułatwia lub utrudnia radiowęzeł i ucieczkę. Tłum na dole (`tlum.js`) rośnie z wysokością; pożycza wygląd z puli przechodniów, bo pula jest prawie pełna. Polubiony Zenon wolniej goni i w holu odwraca wzrok. Etap jest zapisywany. Nagroda: 150 zł, po 30 zł za sześć wyników i karta „Człowiek-Ściana”.

Pliki w `src/misje/mariola/`: zasady bez three.js to `skradanie.js`, `winda.js`, `sciana.js`, `wspinaczka.js`, `pietro.js`, `gonitwa.js`, `trzymanie.js`, `prasa.js`, `wozek.js`, `zegar.js`, `miejsce.js`; przebieg `mariola.js`, `zakradanie.js`, `wspinanie.js`, `przebranie.js`; wnętrza `hotel.js` i `wnetrze/`; pozy `pozy.js`; teksty `kwestie.js` i `straznicy.js`. Wskaźniki: `src/ui/misja-mariola.js`. Test `npm run test:mariola` gra zasady botami.

**Światło wnętrz jest wypieczone** do `public/modele/mariola-swiatlo.bin`. Po przesunięciu ściany, lampy lub mebla w `wnetrze/` uruchom `node scripts/mariola/wypiek.mjs --url http://localhost:5200 --plany <nazwa>` (kilka minut na plan), inaczej cienie zostaną w starym miejscu. Rzeczy z `B.ruchome` wypieku nie potrzebują.

**BTN mówi po śląsku**, prostą pisownią (`niy`, `kaj`, `żech`, `szola` = winda), tak żeby każdy zrozumiał z kontekstu. Jest bezpośredni i skromny: przyznaje się do strachu, szanuje beton i policjanta w pracy, a do wchodzenia na ściany nikogo nie namawia. Teksty są wymyślone: bez cytatów z pierwowzoru i bez jego życia prywatnego. Wskazówki dla gracza (okno, klamka, próg) muszą zostać jednoznaczne.

Skradanie: zasady wzięte z opisów projektantów (Randy Smith o Thiefie, GDC 2006; Mark of the Ninja; Splinter Cell: Blacklist; The Last of Us). Gotowego kodu skradanki z jasną licencją nie było, a Yuka (MIT) dałaby tylko szukanie drogi, które na siatce kratek zajmuje kilkanaście linii.

Gotowe rozwiązania: na GitHubie nie ma otwartej gry ani biblioteki do wspinania kończyna po kończynie, którą dałoby się wziąć (szukane: climbing game, limbs, holds, three.js). Ręce i nogi układa kinematyka odwrotna z `src/people/rig.js`, która już była w grze.

## 11. Gra w S.K.A.T.E. (misja poboczna)

Start: po wygranym wyścigu z brokułami (sekcja 9) albo `?misja=skejt`. Bolo pod wiatą na Zagrodzie prowadzi ranking i mówi, gdzie kto jeździ, a mecze gra się u skaterów, każdy na swoim spocie. Jest ich siedem, od najłatwiejszego:

| Skater | Spot (`SPOTY`) | Gra od rankingu |
|---|---|---|
| Kulka | `rurka`: niska rurka na placu Centralnym | od razu |
| Dany | `murek`: długi murek pod Pałacem | od razu |
| Domino | `belka`: długa ława na Zagrodzie | 940 |
| Gustaw | `granit`: murek na placu Grzybowskim | 970 |
| Majka | `schody`: schody z rurką na budowie teatru | 970 |
| Igła | `scena`: scena na placu Defilad | 1080 |
| Pola | `porecz`: poręcz na schodach przy Złotych Tarasach | 1190 |

 Kod: `src/misje/skejt/`, tablica: `src/ui/misja-skejt.js`, test: `npm run test:skejt` (części `zasady`, `mecze`, `fizyka`; `fizyka --wszystko` przejeżdża cały repertuar).

Zasady: jeden ustawia trik albo linię do trzech trików, drugi musi to powtórzyć. Kto nie powtórzy, dostaje literę, a ustawiający ustawia dalej. Nieudane ustawienie oddaje kolejkę. Zadanie musi użyć przeszkody ze spotu (ślizg po murku, ślizg po rurce albo trik przez całe schody); sam trik na płaskim się nie liczy, ale można go dorzucić do linii. Każde zadanie można ustawić raz na mecz. Przy ostatniej literze są dwie próby. S.K.A. ma trzy litery i waży w rankingu połowę. Zejście z deski na 8 s to walkower.

| Plik | Co robi |
|---|---|
| `zasady.js` | `Mecz`: litery, kolejki, powtórki; `reka()` |
| `triki.js` | trik, ślizg, skok przez schody i linia; zapis kluczem (`kick>nosegrind>-1 kick`, `belka:>5050> + schody heel`), nazwa, trudność, opis gestu, rozpoznanie z lądowania (`zLadowania`, `pasuje`) |
| `skaterzy.js` | `WSZYSCY` (11 skaterów z rankingu), `SKATERZY` (ci ze spotem), `cechy()` (mocne i słabe triki), `Rywal` (co wybiera i czy mu wyjdzie) |
| `miejsce.js` | `SPOTY` (murki, rurki i poręcze składa `krawedz()` z dwóch końców krawędzi): osie, rozbieg, tor jazdy, kamera, dozwolony układ linii i `katalog` zadań |
| `ujecia.js` | ujęcia rywala: siedem kadrów, cięcia, zwolnienie |
| `kwestie.js` | wszystkie teksty |
| `skejt.js` | rozmowy, przebieg meczu, zapis |
| `src/gracz/ranking.js` | wspólny ranking całej gry |

**Jak dobrze gra skater.** Szansa zależy od różnicy między `sila` a trudnością zadania. `rowny` mówi, jak łagodnie spada z trudnością, `lubi` dodaje lub odejmuje siły na dany rodzaj trików, `popisowe` to zadania, od których zaczyna, `nerwy` psują grę przy wielu literach, `ryzyko` pcha w trudniejsze, `spryt` każe celować w to, co graczowi nie wychodzi, a `skora` to odporność na docinki. Mocne i słabe strony wynikają z `lubi`: `cechy(K)` zwraca je słowami, można o nie zapytać skatera przed meczem, a słabego triku nawet najlepszy czasem nie ląduje. Rywala wiezie `Pilot` z misji filmowej na tej samej fizyce co gracza, także gleba jest prawdziwa.

**Ujęcia rywala** (`ujecia.js`). Każdy kawałek przejazdu ma dwa ujęcia: najazd i trik, z cięciem 3,4 m przed wybiciem. Są: `wozek` (bok), `rybie` (tuż za skaterem, rybie oko), `przodem`, `niskie` (z ziemi przy lądowaniu), `tele` (długi obiektyw), `gora` i `start` (przy rozbiegu). Pary są w `MONTAZ` i zmieniają się z każdą próbą. `dobre()` odrzuca ujęcie, w którym coś zasłania skatera, a gdy przed obiektyw wejdzie przechodzień, `pilnuj()` tnie na inne. Główny trik leci w powietrzu dwa razy wolniej (`zwolnienie`), po glebie kamera powoli się zbliża. Kamera zostaje po wolnej stronie spotu (`bok`). Sprawdzona biblioteka: Klipp (pmndrs, MIT), ale jest eksperymentalna i nie zna przeszkód ani osi spotu, więc nie ma jej w projekcie.

**Ranking** (`src/gracz/ranking.js`, zakładka „Ranking” w menu). Oskar zaczyna od 900. Mecz liczy się wzorem Elo, a za misje i wyzwania są stałe punkty, każdy tylko raz (`ZA_MISJE`, `ZA_WYZWANIE`). Tabela skaterów to `TABELA`. Nowa misja daje punkty na dwa sposoby: wpis w `ZA_MISJE` albo `ranking.raz('klucz', ile, 'za co')`, na przykład za sekwencję nagraną na spocie.

**Turnieje.** `start({ o, R, ile, stawka, zaczyna, spot, po })` uruchamia mecz na dowolnym spocie. Z `po` mecz nie rusza rankingu, zapisu ani pieniędzy, tylko oddaje `{ wygral, walkower, litery, stracone }`. `skejt.turniej` = id spotu chowa jego stałego skatera i ucisza pozostałych. W czasie meczu `luz()` usuwa ludzi z toru jazdy.

**Nowy rywal** = spot w `SPOTY` (tor, na czym się gra, katalog; schodzący w dół ma `grunt(u)`), wpis w `WSZYSCY` z polem `spot` (te same osoby co w `TABELA`), `gra: true` w `TABELA`, wpis na mapie w `src/main.js`, osoba w `STALI` i teksty. Potem `npm run test:skejt`: sprawdza siłę, wolne miejsca, kamerę i to, czy rywal naprawdę ląduje to, co ustawia.

Gotowe rozwiązania: na GitHubie są tylko losowarki trików (tricktionary, game-of-skate) bez rywala i bez licencji, więc nic z nich nie wzięto. Biblioteki rankingowe (glicko2, openskill, elo-rating) są zbędne, bo Elo to jeden wzór.

## 12. Linie na spotach (`src/misje/linie/`)

Zadania na desce: pięć linii na spotach i siedem, w których skater jedzie przodem, a gracz powtarza po nim triki (pomysł Tadeusza, wzór: Skate 3). Start bez podróży: `?misja=linia-palac`, także `rurka`, `maluch`, `fortepian`, `budowa`, `igla`, `kluska`, `fela`, `gwozdz`, `rysa`, `mlody`, `pestka`.

| Linia | Poziom | Triki |
|---|---|---|
| Linia pod Pałacem (`palac`) | trudne | ławka: 50-50, pop shove-it out; kickflip; murek: heelflip nosegrind, kickflip out; 50-50, 360 flip out |
| Ławka i dwa razy ta sama rurka (`rurka`) | średnie | 50-50, kickflip out; tailslide, pop shove-it out; nosegrind, heelflip out |
| Nad maluchem (`maluch`) | średnie | murek: 50-50, pop shove-it out; kickflip nad maluchem; 360 flip |
| Koncert na trzy krawędzie (`fortepian`) | średnie | kickflip; skrzynia: 50-50, heelflip out; fortepian: nosegrind, 50-50, pop shove-it out |
| Przejazd przez budowę (`budowa`) | trudne | kickflip; 50-50, heelflip out; boardslide na rurce, pop shove-it out |
| Jedź za Igłą (`igla`) | średnie | ławka: 50-50; varial kickflip; nosegrind, heelflip out; pop shove-it; granit: kickflip 50-50, 360 flip out |
| Schodki za Kluską (`kluska`) | łatwe | pop shove-it na schodki trybuny; kickflip na podeście; heelflip z podestu; ławka: 50-50 |
| Trzy razy murek za Felą (`fela`) | łatwe | 50-50, pop shove-it out; nosegrind; 50-50, kickflip out |
| Wystawa za Gwoździem (`gwozdz`) | średnie | 50-50, pop shove-it out; nosegrind, heelflip out; 50-50, kickflip out; 360 flip |
| Szyny i skrzynia za Rysą (`rysa`) | średnie | varial kickflip; boardslide, pop shove-it out; 50-50, kickflip out |
| Młody i szyna (`mlody`) | trudne | kickflip 50-50, 360 flip out; hardflip; heelflip nosegrind, laser flip out |
| Pestka nie czeka (`pestka`) | trudne | murek: varial kickflip 50-50, 360 flip out; nosegrind, heelflip out; laser flip; ławka: 50-50, hardflip out |

Nagrody i punkty zależą tylko od poziomu (`TRUD` w `src/skate/spots.js`): linia łatwa 50 zł i 15 pkt, średnia 90 zł i 25 pkt, trudna 140 zł i 40 pkt; wyzwanie z menu 30 zł i 5 pkt, 50 zł i 10 pkt, 80 zł i 20 pkt.

- **Jeden opis**: `zadania.js`. Z tych samych liczb jeździ pilot i z nich `Proba` sprawdza gracza. Nowa linia to wpis w `OPISY` i `npm run test:linie`: pilot musi ją przejechać na prawdziwej fizyce.
- **Gęstość**: między lądowaniem a następnym wybiciem mijają najwyżej 2,2 s, a ponad połowa trików jest na przeszkodach, nie na płaskim (życzenie Tadeusza; oba pilnuje test). Gracz, który przejedzie 5 m za miejsce triku albo 9 m od ostatniego lądowania, zaczyna od nowa. Samo ollie i manual nic nie kosztują.
- **Przebieg**: `linie.js`. Kreda na ziemi, E albo B, po pudle od razu powrót na start, bez limitu prób. Zejście z deski kończy zadanie. Nagroda i punkty są jednorazowe (`linia-<id>` w portfelu i w rankingu).
- **Jazda za skaterem**: pole `za`. Prowadzący (`Aktor`) stoi 7 m przed graczem, rusza razem z nim i zwalnia, gdy gracz zostaje (`ZWOLNIJ`). Nazwa triku pojawia się w chwili, gdy skater go robi, i zostaje na kolejne próby. `cam.bok` przesuwa kamerę, żeby gracz go nie zasłaniał.
- **Prowadzący nie może się wywrócić**: przed krawędzią wraca do pełnego tempa (`zwolnij()`), bo przy wolnym najeździe nie doleciałby na nią, a po ostatnim triku ani krawężnik, ani trawa nikogo nie wywracają (`bezpiecznie()`). `linie-test.mjs` stawia też bryły innych misji (plan „Statysty”, rywale S.K.A.T.E.): stoją w mieście zawsze, więc linia musi je omijać.
- **Test „razem”** w `linie-test.mjs` puszcza gracza i prowadzącego naraz, z tym samym zwalnianiem co gra. Przejazd ma działać z zapasem: gdy pojedyncza liczba decyduje, czy wyjdzie, prowadzący w grze się wywróci. Gdy miejsce 7 m za prowadzącym jest zajęte, linia podaje `skad`.
- **Siedzący**: na czas linii znikają ludzie siedzący do 2 m od trasy (`Idlers.zwolnij`), bo skater wpadał w nich na ławce.
- **Trudne wyzwania**: pięć wpisów z `trasa: true` w `SPOTS`, a ich start i przejazd pilota w `trudne.js`. Dzięki temu test sprawdza, że każde da się zrobić.
- **Tor linii na ziemi** (wybór Tadeusza z pięciu propozycji): `zapis.js` nagrywa prawdziwy przejazd pilota po kawałku, `tor.js` robi z niego cienką linię, a kropki to miejsca wybicia. Barwa to trudność: zielona, żółta, czerwona. Krycie 25% (`KRYCIE`), a tor nie leży cały czas: rozwija się przez sekundę od startu (w trakcie linii od gracza, na 40 m), zwija od tyłu i na sekundę znika (`rozwin()`, życzenia Tadeusza). Zwykłe wyzwania mają prosty tor od startu do krawędzi. Widać go do 60 m, a w trakcie linii tylko jej własny. Gdy kilka torów biegnie tym samym pasem, widać ten, którego start jest bliżej (`pasy()`).
- **Rodzaj ślizgu z zadania**: linie i S.K.A.T.E. ustawiają `skater.chce` na ślizg, który gracz ma zrobić. Wtedy o noseslide, tailslide, boardslide i lipslide decyduje strona obrotu, a nie to, ile centymetrów deska doleciała ani gdzie po flipie została gałka. Poza zadaniami `chce` jest `null` i nic się nie zmienia. Pilnuje tego `gesture-test.mjs` (niedokładny gracz, regular, goofy i Hardcore).
- **Gotowe rozwiązania**: linia i ocena korzystają z tego, co już jest w grze (`Pilot`, `Aktor`, zapis trików i ekran z gry w S.K.A.T.E., ranking). Na GitHubie sprawdziliśmy przeglądarkowe gry o deskorolce w three.js: `soma-skate` ma licencję GPL-3.0, `skate-park`, `lunarpup` i `skate-game` nie mają żadnej, a `uw-simulator` (MIT) to cała osobna gra. Ocena linii i tak zależy od zdarzeń naszej fizyki deski, więc nic stamtąd nie wzięliśmy.

## 13. Turnieje S.K.A.T.E. (misja poboczna)

Zapisy prowadzi Bolo na Zagrodzie (odpowiedź „Turnieje”), od razu po odbiciu skateparku albo z `?misja=turniej`. Kod: `src/misje/turniej/`, drabinka na ekranie: `src/ui/turniej.js`, test: `npm run test:turniej`.

W każdym turnieju gra 12 skaterów razem z Oskarem. Pole to skaterzy z rankingu i goście, którzy grają tylko w turniejach (`GOSCIE`). Rozstawienie wynika z elo: pierwsza czwórka ma wolny los, pozostałych ośmiu gra pierwszą rundę, dalej ćwierćfinał, półfinał i finał. Przegrana kończy turniej, a reszta drabinki rozgrywa się sama. Zaczyna niżej rozstawiony. Wczesne rundy są do trzech liter, finał (a od „Betonowej Ligi” także półfinał) do pięciu.

Turniejów jest pięć (`TURNIEJE` w `zawody.js`). Następny otwiera się po wygraniu poprzedniego i wymaga minimalnego elo, równego progom poziomów z rankingu: 980, 1080, 1190, 1310 i 1430. Próg liczy się tylko przy zapisie. Cały turniej gra się na jednym spocie, za każdym razem innym i coraz trudniejszym: długi murek, murek na placu Grzybowskim, schody na budowie teatru, scena, poręcz przy Złotych Tarasach. Ekran drabinki podaje mocne i słabe triki następnego rywala (`cechy()`). Można przerwać między meczami: stan jest w zapisie misji (`trwa`), a następny rywal czeka na spocie.

| Plik | Co robi |
|---|---|
| `zawody.js` | spis turniejów i gości, progi, drabinka, mecze bez Oskara (`dograj`); bez three.js |
| `widownia.js` | wolne miejsca przy spocie dla pozostałych zawodników |
| `kwestie.js` | teksty |
| `turniej.js` | zapisy, ludzie na spocie, przejście z meczu do meczu, nagrody |

Mecz prowadzi `skejt.js`: `start({ o, R, ile, spot, zaczyna, po })`, a po ostatniej literze oddaje wynik do `po`. Mecze bez Oskara liczą te same klasy `Mecz` i `Rywal`, na ćwiartce katalogu spotu. Gość spoza tabeli wchodzi do rankingu przez `ranking.mecz(id, wygral, { gosc })`: zmieniają się tylko punkty Oskara.

**Nowy turniej** = wpis w `TURNIEJE` (11 osób, spot, próg, nagroda) i zdanie w `MISTRZ`. **Nowy gość** = wpis w `GOSCIE`, osoba w `STALI` i `Z_MISJI` pod `turniej-<id>` i zdanie w `WITA`.

Gotowe rozwiązania: brackets-manager (MIT) wymaga własnej bazy danych i pola o rozmiarze potęgi dwójki, tournament-pairings jest na GPL, a bracketry i brackets-viewer rysują drabinkę po swojemu i nie znają pada. Drabinka 12 osób to kilkanaście linii, więc nic z nich nie wzięto.

## 14. Własne linie gracza

Życzenie Tadeusza z 31 grudnia 2026: „jak zrobimy jakąś swoją linię, to ona się zapisuje i możemy sobie później ją nagrać dowolnie”. Kod: `src/misje/moje-linie/`, ekran `src/ui/moje-linie.js`, test `npm run test:moje-linie`.

- **Zapis** (`zapis.js`): `Rejestrator` dostaje stan fizyki w każdej klatce jazdy (`skate.nagrywa` w `session.js`), najwyżej ok. 80 razy na sekundę. Linia to co najmniej 2 triki (`MIN_TRIKI`; same ollie się nie liczą) z przerwami do 5 s (`PRZERWA`), bez gleby. Zapisuje się sama z rozbiegiem 2,6 s i 1,8 s po ostatnim triku. Gleba nie zapisuje linii, ale przejazd zostaje pod „Zapisz ostatni przejazd”. Minuta jazdy to ok. 1 MB.
- **Zapisujemy stan, nie klawisze**, bo to samo wejście przy innym przechodniu na trasie dałoby inny przejazd, a stan da się dopełnić między klatkami w zwolnionym tempie. Nowe pole `Skater`, które czyta postać albo dźwięk, dopisz do `LICZBY`, `STANY` lub `ZLOZONE`. Test wypisze brakujące. Zmiana układu nie psuje starych zapisów, bo każdy niesie listę kolumn (`kol`).
- **Obiekty zagnieżdżone** (`grind`, `flip`, `man`) zachowują tożsamość przez `nr`: postać poznaje nowy ślizg po innym obiekcie, więc nowy obiekt w każdej klatce trząsłby kolanami przez cały ślizg.
- **Pamięć** (`magazyn.js`): IndexedDB `warszawa3d.linie`. Zostaje 30 ostatnich linii i wszystkie zatrzymane na stałe.
- **Odtwarzanie** (`duch.js`): `Duch` ma te same pola co `Aktor`, więc wchodzi wprost do `Filmowanie`. Auta go nie widzą i mogą przez niego przejechać.
- **Kręcenie**: `plan.js` (przejazd w kółko, kamera z `kamera.js`: śledzi, jedzie obok albo wolna; tempo 100, 50 i 25%; obraz czysty 1920 × 1080 albo VX-1000) i zwykłe filmowanie z deski (`film/filmowanie.js`). Po każdym jest podgląd z zapisem na dysk.
- W okolicach Zamku nie działa, bo misje się tam nie wczytują.

Gotowe rozwiązania (przegląd GitHuba z 31 grudnia 2026): projekty z powtórkami w three.js, na przykład `yassinsolim/nordschleife-racer` i `VShirokun/RL-Episode-Inspector` (oba MIT), zapisują położenie auta lub robota i nie przeniosą pozy na desce. Wzięliśmy więc własną mechanikę filmowania z sekcji 5.
