# Wysokości budynków z Geoportalu

- **Źródło:** Numeryczny Model Pokrycia Terenu (NMPT), siatka 0,5 m, Główny Urząd Geodezji i Kartografii. Pobrane 27 grudnia 2026 z usługi WCS `mapy.geoportal.gov.pl/wss/service/PZGIK/NMPT/GRID1/WCS/DigitalSurfaceModel` (warstwa `DSM_PL-EVRF2007-NH`; w opisie usługi: `fees: none`, `accessConstraints: none`). Teren pod budynkami: NMT 1 m z usługi opisanej w `docs/zamek/teren.md`.
- **Warunki:** „Dane NMPT są dostępne bezpłatnie i możliwe do dowolnego wykorzystania.” (https://www.geoportal.gov.pl/pl/dane/numeryczny-model-pokrycia-terenu-nmpt/, sprawdzone 27 grudnia 2026).
- **Podpis:** w grze i w dokumentach podajemy „Wysokości i dachy budynków: GUGiK” (do 28 grudnia „Wysokości budynków: GUGiK, NMPT”) (powód: `docs/zamek/teren.md`).
- **Data skanu:** 27 kwietnia 2025, skaning laserowy, błąd średni wysokości 0,05 m (arkusze N-34-139-A-c-1-1 i -1-3 oraz N-34-138-B-d-2-2, w zasobie od 17 listopada 2025). Czwartego arkusza (-2-4) nie sprawdzałem. Usługa WCS nie podaje, z którego roku bierze dane; rok 2025 przyjmuję ze skorowidza, a pasują do niego puste działki Upper One i The Cloud One.
- **Wyjątek od zasady „tylko OpenStreetMap”:** dotyczy wysokości i kształtów dachów. Obrysy i piętra dalej pochodzą z OSM.

## Pas 100 m ze stycznia 2027

Po poszerzeniu mapy (`docs/referencje-pas-100.md`) doszły wysokości ok. 260 budynków i 125 dachów, liczone tak samo, z tego samego skanu. Okna pomiaru: `scripts/budynki/okna-100.json`. Liczby niżej dotyczą mapy sprzed poszerzenia.

## Co jest w skanie i co zmieniliśmy

- Zmierzyliśmy 649 brył w 463 budynkach. Reszta (wiaty, altany, wąskie łączniki) jest za mała na próbkę co 2,5 m.
- Zmieniliśmy **302 bryły w 248 budynkach** z 705: 255 brył urosło, 47 zmalało. Mediana zmiany to 4,2 m; 125 brył zmieniło się o ponad 5 m, 24 o ponad 10 m.
- 282 z tych brył miały wysokość z liczby pięter, 15 z tagu `height`, 5 z domysłu.
- **Liczba pięter × 3,2 m zaniżała kamienice:** licząc z dachem, na piętro przypada w skanie zwykle ok. 4,1 m. Domy pięciopiętrowe miały w grze 16 m, a w skanie mają od 17 do 27 m (mediana 20 m).
- **Tag `height` jest dość dokładny:** mediana różnicy 1,3 m. Przy liczbie pięter mediana wynosi 3,4 m.
- Szesnastopiętrowe bloki były za wysokie o ok. 4 m, bo piętro ma tam 2,9 m, a nie 3,2 m.

## Jak to działa

1. `node scripts/budynki/wysokosci.mjs pobierz <folder>` ściąga 79 okien wokół zabudowy (`okna.json`), próbka co 2,5 m, razem ok. 3,7 MB, i teren co 8 m. Folder trzymaj poza gitem. Usługa liczy jedno okno od 20 do 90 sekund, więc całość trwa niecałą godzinę.
2. `node scripts/budynki/wysokosci.mjs licz <folder>` liczy wysokość każdej bryły i zapisuje `scripts/budynki/wysokosci-gugik.json` (grupa lub bryła → centymetry nad terenem). Potrzebuje `data/raw`.
3. `npm run data:build` używa tego pliku (`src/data/skan.js`).

**Pomiar.** Bierzemy punkty z wnętrza obrysu, co najmniej 1,5 m od ścian (1 m przy wąskich bryłach) i poza wyższymi częściami tego samego budynku. Przy równym dachu liczy się mediana. Przy uskokach liczy się najwyższy poziom, który zajmuje co najmniej 30% rzutu, więc kominy, anteny, korony drzew i dźwigi odpadają. Dachy dwu- i czterospadowe dostają osobno okap i kalenicę. Teren jest w układzie PL-KRON86, a skan w PL-EVRF2007; różnicę (0,208 m) mierzymy na otwartej ziemi. Pod Varso i Widok Towers NMT pokazuje jeszcze wykopy budowy (do 15 m w głąb), dlatego przy takiej różnicy liczy się teren 70–130 m dalej.

**Kolejność źródeł.** Najpierw `KNOWN` z polem `h` (`src/data/facades.js`), potem `height` z OSM, jeśli różni się od skanu najwyżej o 2 m, potem skan, na końcu liczba pięter i domysł. Różnic do 1,5 m nie ruszamy.

**Piętra.** Liczba kondygnacji zostaje z OSM, jeśli piętro ma od 2,7 do 4,5 m; inaczej zmienia się do najbliższej pasującej. Styl elewacji zależy od wysokości, więc bierzemy go z wysokości sprzed skanu, żeby kamienica nie zamieniła się w biurowiec.

**Kontrola pomiaru.** Rondo 1: w OSM 159 m, w skanie 159,3 m. Q22: 155 m i 155,1 m. Varso Tower, wyższa część korpusu: 230 m i 230,1 m. Szesnastopiętrowe bloki przy Grzybowskiej: 51,2 m z liczby pięter, 47,1 m w skanie (piętro 2,9 m).

## 40 największych różnic

Wysokości w metrach nad terenem, po jednej bryle na budynek. „Było” to wysokość w grze sprzed zmiany. Przy InterContinentalu pomiar trafił w niską część obrysu, nie w wieżę.

| Budynek | x, z | Było | Skan | Różnica | Skąd była wysokość | Co zrobiono |
|---|---|---|---|---|---|---|
| InterContinental `w30611691` | -241, -61 | 164,0 | 19,1 | −144,9 | `height` 164 | pominięte: własny model |
| Upper One `w1596724340` | -668, -499 | 108,8 | 3,2 | −105,6 | liczba pięter: 34 | pominięte: w skanie pusto albo dużo niżej |
| Ilmet `w140367961` | -558, -41 | 103,0 | 23,9 | −79,1 | `height` 103 | pominięte: własny model |
| PZU Tower `w1035816957` | -561, -522 | 16,0 | 87,6 | +71,6 | liczba pięter: 5 | pominięte: część o nierównym dachu |
| The Cloud One Hotel `w1596724339` | -678, -537 | 54,4 | −0,3 | −54,7 | liczba pięter: 17 | pominięte: w skanie pusto albo dużo niżej |
| Zielna 37B `w98345938` | 9, -473 | 25,6 | 52,9 | +27,3 | liczba pięter: 8 | zmienione |
| Zgoda 12 `w1409403370` | 364, -217 | 9,0 | 32,8 | +23,8 | liczba pięter całości: 11 | zmienione |
| Central Point `w1434330154` | 101, -402 | 70,4 | 92,8 | +22,4 | liczba pięter: 22 | pominięte: skórka z wysokościami wpisanymi na sztywno |
| Atelier Residence `r6947575` | -43, -468 | 25,6 | 45,9 | +20,3 | liczba pięter: 8 | zmienione |
| Pasaż Saski `w34627273` | -416, -606 | 9,6 | 29,4 | +19,8 | liczba pięter: 3 | zmienione |
| bez adresu `w961451263` | -449, 584 | 29,0 | 10,2 | −18,8 | `height` 29 | zmienione |
| Złota 1 `r19286168` | 471, -113 | 6,4 | 24,8 | +18,4 | liczba pięter: 2 | zmienione |
| bez adresu `w337567096` | 302, -341 | 22,0 | 5,4 | −16,6 | domysł (brak danych w OSM) | pominięte: w skanie pusto albo dużo niżej |
| Rondo 1 `w234881017` | -441, -83 | 100,0 | 83,4 | −16,6 | `height` 100 | pominięte: skórka z wysokościami wpisanymi na sztywno |
| Świętej Barbary 2 `w118254292` | 300, 475 | 25,6 | 41,6 | +16,0 | liczba pięter: 8 | zmienione |
| Naczelny Sąd Administracyjny `w29090524` | 449, -223 | 19,2 | 33,2 | +14,0 | liczba pięter: 6 | zmienione |
| bez adresu `w221742619` | 205, -466 | 22,4 | 8,5 | −13,9 | liczba pięter: 7 | zmienione |
| bez adresu `w118255139` | 472, 610 | 16,0 | 29,8 | +13,8 | liczba pięter: 5 | zmienione |
| Centrum Systemów Telekomunikacyjnych `w439012549` | 205, 439 | 16,0 | 29,4 | +13,4 | liczba pięter: 5 | zmienione |
| Jasna 17 `w392078384` | 278, -500 | 9,6 | 23,0 | +13,4 | liczba pięter: 3 | zmienione |
| Grzybowska 3 `w98345944` | -255, -569 | 48,8 | 36,3 | −12,5 | `height` 48.8 | zmienione |
| Złota 11 `w1548923481` | 371, -79 | 12,8 | 24,9 | +12,1 | liczba pięter: 4 | zmienione |
| Jana Pankiewicza 1 `w118252379` | 123, 400 | 16,0 | 27,7 | +11,7 | liczba pięter: 5 | zmienione |
| Świętej Barbary 12 `w988965454` | 135, 523 | 16,0 | 27,5 | +11,5 | liczba pięter: 5 | zmienione |
| Spektrum Tower `w983724050` | -450, -332 | 133,0 | 121,6 | −11,4 | `height` 133 | pominięte: skórka z wysokościami wpisanymi na sztywno |
| Kamienica Wolanowskiego `w98345907` | -120, -519 | 12,8 | 24,2 | +11,4 | liczba pięter: 4 | zmienione |
| bez adresu `w118254309` | 128, 493 | 9,6 | 21,0 | +11,4 | liczba pięter: 3 | zmienione |
| Tytusa Chałubińskiego 9 `w222875406` | -278, 561 | 24,5 | 35,9 | +11,4 | `height` 24.5 | zmienione |
| Ufficio Primo `w25911097` | 203, 584 | 16,0 | 27,3 | +11,3 | liczba pięter: 5 | zmienione |
| Skysawa `w961565575` | -452, -236 | 30,0 | 41,3 | +11,3 | `height` 30 | pominięte: skórka z wysokościami wpisanymi na sztywno |
| The Westin Warsaw `w966808227` | -643, -411 | 86,0 | 74,9 | −11,1 | `height` 86 | pominięte: część o nierównym dachu |
| Filharmonia Narodowa `w1557431881` | 358, -291 | 16,0 | 26,9 | +10,9 | liczba pięter: 5 | pominięte: część o nierównym dachu |
| Life Building `w993686576` | -687, -578 | 44,5 | 55,3 | +10,8 | `height` 44.5 | pominięte: część o nierównym dachu |
| Hoża 42 `r4749678` | 596, 575 | 12,8 | 23,5 | +10,7 | liczba pięter: 4 | zmienione |
| Cosmopolitan `w240119156` | -297, -407 | 27,0 | 16,5 | −10,5 | `height` 27 | pominięte: skórka z wysokościami wpisanymi na sztywno |
| Park Avenue `w696919321` | -60, 683 | 19,2 | 29,6 | +10,4 | liczba pięter: 6 | zmienione |
| Hotel Warszawa `w1458812124` | 424, -436 | 19,2 | 29,2 | +10,0 | liczba pięter: 6 | zmienione |
| bez adresu `w903924224` | 486, -66 | 18,0 | 28,0 | +10,0 | domysł (brak danych w OSM) | zmienione |
| Warsaw Towers `w239291195` | -276, 13 | 19,0 | 9,1 | −9,9 | `height` 19 | pominięte: skórka z wysokościami wpisanymi na sztywno |
| Złota 3 `w29021443` | 434, -116 | 16,0 | 25,7 | +9,7 | liczba pięter: 5 | zmienione |

## Czego nie wolno ruszać

1. **Nowsze niż skan, w budowie albo rozebrane** (w skanie pusto lub dużo niżej): Upper One i The Cloud One Hotel oraz małe obiekty `w118254315`, `w1426195738`, `w1026554195`, `w895663454`, `w1021611528`, `w140367429`, `w1429046292`. Biurowiec `w337567096` (302, −341) ma w skanie 5,4 m zamiast 22 m i zostaje bez zmian, bo wisi na nim siatka reklamowa.
2. **Budynki z własnym modelem** (80 grup z listy `MODELS`, m.in. Pałac Kultury, InterContinental, Złota 44, PAST-a, Dworzec Centralny).
3. **Skórki i ozdoby z wysokościami wpisanymi na sztywno:** 46 grup z `RESTYLE` (m.in. Rondo 1, Varso, Q22, Spektrum, Skysawa, Central Point, Centrum LIM) i 8 grup z ozdobami w `decor/obwod.js` (Poczta Główna, Al. Jerozolimskie 47, 49 i 87, Marszałkowska 136 i 140, `w983726371`, `w983726372`).
4. **Windy i wiaty metra** (18 grup), bo rysują je osobne moduły.
5. **Wysokości ze zdjęć** (22 budynki w `KNOWN` z polem `h`).
6. **Części o bardzo nierównym dachu** (24 bryły, m.in. PZU Tower, Westin, Filharmonia, Polonia Palace, Astoria) i 10 wieżyczek, przy których najwyższy punkt skanu potwierdza `height`.

### Miejsca, w których skan nie zgadza się z naszym modelem

Tych budynków nie ruszałem. Warto je poprawić ręcznie razem z ozdobami:

| Budynek | W grze | W skanie |
|---|---|---|
| Al. Jerozolimskie 53, 57 (`KNOWN`) | 21,6 i 21,4 m | 27,1 i 27,5 m |
| Kamienica Hoserów i Kamienica Lipińskiego (`KNOWN`) | 19,6 i 20,8 m | 27,4 m |
| Instytut Ekonomiki Rolnictwa (`KNOWN`) | 21 m | 27,4 m |
| Złota 65 i 65A (`KNOWN`) | 20,6 i 21,4 m | 26,9 i 25,8 m |
| Chmielna 32 i 24 (`KNOWN`) | 28 i 19 m | 23,3 i 15,5 m |
| Central Point, wieża | 70,4 m | 92,8 m |
| M76 | 35,2 m | 44,2 m |
| Poczta Główna, skrzydło | 22,4 m | 29,6 m |
| Skysawa, niższa część | 30 m | 41,3 m |
| Rondo 1, niższa część | 100 m | 83,4 m |
| Kaskada | 44,8 m | 37,3 m |
| Ilmet | 103 m | od 20 do 75 m, wygląda na rozbiórkę w toku |

Skan mierzy najwyższy duży poziom dachu. Jeśli wysokość w `KNOWN` była liczona ze zdjęcia do gzymsu, część różnicy (2–4 m) to sam dach.

### Skutki uboczne

- Dwie z dziesięciu prac graffiti namalowanych wysoko na ścianach szczytowych zasłonił teraz wyższy sąsiad: (63, 448) i (449, 607). Nic nie wisi w powietrzu; nowe miejsca wybierze `node scripts/graffiti/rozmiesc.mjs`.
- Cztery parterowe hale i pawilony mają jedną kondygnację o wysokości 4,7–5,3 m, bo takiej wysokości nie da się podzielić na piętra po 2,7–4,5 m.
- Pl. Grzybowski 6 dostał elewację kamienicy zamiast bloku, bo po zmianie wysokości styka się z sąsiadem. Jeśli to blok, wystarczy wpis `e: 3` w `KNOWN`. Trzy parterowe budynki szkolne i biurowe przestały wyglądać jak garaże, bo mają ok. 6 m.
- Jeden budynek (`w118252383`) jest teraz dość wysoki, żeby pomieścić lokal, więc lokali jest 1038 zamiast 1037.

Lista grup z powodami jest w polu `pomin` pliku `wysokosci-gugik.json`; ręczne wpisy dodaje się w `scripts/budynki/pomin.json`.

## Prawdziwe kształty dachów (LoD2)

- **Źródło:** modele budynków 3D LoD2, Główny Urząd Geodezji i Kartografii, `https://opendata.geoportal.gov.pl/InneDane/Budynki3D/LOD2/1465_gml.zip`, katalog `Modele_3D`, cztery arkusze centrum: N-34-138-B-d-2-2, N-34-138-B-d-2-4, N-34-139-A-c-1-1, N-34-139-A-c-1-3. Pobrane 28 grudnia 2026. Dane bezpłatne, do dowolnego wykorzystania.
- **Wiek:** paczka z listopada 2018, a rok źródła przy każdym budynku to 2012. Nowszych domów i nadbudówek tam nie ma.
- **Wynik:** 165 budynków w centrum ma prawdziwe połacie, kalenice, szczyty i poziom okapu. Reszta zostaje płaska, bo jest płaska także w LoD2, jest za mała albo ma własny model lub ozdoby na stałej wysokości.
- **Wymyślone:** pokrycie dachu (poza tagami OSM), kominy, okna w połaciach, lukarny i anteny. LoD2 ich nie zawiera.

**Jak zrobić od nowa.** Rozpakowane pliki `.gml` włóż do folderu poza gitem. `node scripts/budynki/dachy.mjs <folder>` przelicza je na układ gry (`uklad.mjs`), `python3 scripts/budynki/dachy.py <folder>` (biblioteka shapely, BSD) przycina połacie do obrysów z OSM i zapisuje `scripts/budynki/dachy-gugik.json`. `npm run data:build` wstawia je jako ostatni krok (`src/data/dachy.js`). Bez surowych danych OSM to samo robi `node scripts/budynki/wstaw-dachy.mjs` na `city.json` bez dachów.

**Kiedy dach jest brany.** LoD2 pokrywa co najmniej 75% obrysu, co najmniej jedna czwarta dachu jest nachylona o ponad 7°, a jego górny poziom różni się od skanu z 2025 r. najwyżej o 4,5 m. Większa różnica oznacza zwykle przebudowę. Bryły, na których stoi inna część tego samego budynku, zostają bez zmian.

**Okap.** Wysokość ścian (`y1`) to poziom dachu przy ścianach od ulicy (25. percentyl). Różnic do 0,6 m nie ruszamy, a wysokość ze zdjęć (`KNOWN` z `h`) jest zawsze ważniejsza. Ściana z wyższym okapem dostaje w grze własną wysokość piętra (`nadbudowa` w `src/world/dachy-lod.js`), a szczyty i uskoki są z gładkiego tynku.

## Przebudowa miasta zmienia też nazwy sklepów

`npm run data:build` bez żadnych zmian w kodzie nie daje dziś takiego samego `city.json`, jaki był w repozytorium. Bryły (1569), kafle (59) i położenia 1037 lokali są identyczne. Różnią się tylko lista `names` i numery nazw w `sh` u 186 brył. Powód: commit 5ee1f38c cofnął w `city.json` nazwy z commita 3bfb2898 („Własne logo dla 618 sklepów”), ale kod je dalej tworzy. W cofniętym pliku własne logo miały 154 nazwy z 677, po przebudowie ma je 617 z 666. Plik `zamek.json` nie był przebudowywany.

## Co jeszcze jest w Geoportalu

Z tej tabeli wdrożone są tylko dachy LoD2 (rozdział wyżej). Rozmiary sprawdzone 27 grudnia 2026 bez pobierania paczek.

| Dane | Rozmiar | Warunki | Co by dały |
|---|---|---|---|
| LoD2, modele budynków z kształtem dachu (`InneDane/Budynki3D/LOD2/1465_gml.zip`) | 116,5 MB dla Warszawy; 4 arkusze centrum ok. 8,9 MB (da się wyjąć osobno) | bezpłatne, dowolne wykorzystanie | **Wdrożone 28 grudnia 2026.** Prawdziwe kalenice, mansardy i lukarny; OSM ma `roof:shape` tylko przy części domów. Stan na 2017 r., więc nowe wieżowce trzeba pominąć |
| BDOT10k, powiat 1465 (GML) | 89 MB; pojedyncze warstwy od 0,1 do 9 MB | bezpłatne, dowolne wykorzystanie | Rodzaj nawierzchni i szerokość jezdni (`SKJZ`), umocnienia i nasypy (`BUUO`, `BUZM`), obiekty orientacyjne (`OIOR`), wysokie urządzenia (`BUWT`). Osobnej warstwy latarni na liście nie ma. Zawartości warstw nie sprawdzałem |
| Ortofotomapa (WCS TrueOrto) | zależy od wycinka; całe centrum co 0,25 m to ok. 85 MB bez kompresji (szacunek) | do sprawdzenia przed pobraniem | Kolory dachów, układ trawników i zużycie jezdni. Do pomiarów, nie jako gotowa tekstura |
| Pełny NMPT 0,5 m | 139,8 MB na arkusz | bezpłatne, dowolne wykorzystanie | Tarasy i nadbudówki wysokich budynków, korony drzew. Próbka co 2,5 m wystarcza do samych wysokości |
| GESUT i BDOT500 (latarnie, włazy, płoty, drzewa z miasta) | brak paczki: publicznie jest tylko podgląd WMS | dane wektorowe wydaje urząd miasta; warunki niepotwierdzone | Dokładne miejsca latarni i włazów, których nie ma w OSM. Wymaga wniosku do miasta |
