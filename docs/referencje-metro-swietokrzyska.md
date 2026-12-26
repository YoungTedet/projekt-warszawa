# Metro Świętokrzyska (M1 i M2): źródła i plan budowy

Stan: gotowa część 1 (kod dla wielu stacji). Reszta to na razie źródła i plan. Zdjęcia służyły tylko do oglądania. Google Maps i Street View nie były używane.

## Źródła

- **Układ:** © autorzy OpenStreetMap, ODbL, odczyt 26.12.2026. Obrysy pomieszczeń, peronów, biegów, wind i torów w metrach gry: `docs/dane/osm-swietokrzyska.json`. Liczby stopni są w `data/raw/osm.json`.
- **Tekst:** [Wikipedia PL](https://pl.wikipedia.org/wiki/%C5%9Awi%C4%99tokrzyska_(stacja_metra)) (CC BY-SA 4.0), przeczytana w całości; [Wikipedia DE](https://de.wikipedia.org/wiki/U-Bahnhof_%C5%9Awi%C4%99tokrzyska); [kb.pl o łączniku](https://kb.pl/aktualnosci/transport/absurdalne-rozwiazanie-na-warszawskiej-stacji-metra-co-mieli-na-mysli-projektanci/). Strony stacji na metro.waw.pl zwracają błąd 404.
- **Zdjęcia:** Wikimedia Commons, [kategoria „Świętokrzyska metro station”](https://commons.wikimedia.org/wiki/Category:%C5%9Awi%C4%99tokrzyska_metro_station). Obejrzane 25:

| Skrót | Pliki | Licencja |
|---|---|---|
| A1, A2 | 2024 Warszawa metro Świętokrzyska, przejście podziemne, 1 i 3 (antresola) | CC0 |
| L1–L3 | 2025 Warszawa metro Świętokrzyska przy łączniku do M2, 1 i 2; łącznik, 1 | CC0 |
| L4 | A14 Świętokrzyska – łącznik, Otwarcie M2, 2015-03-08 | CC BY-SA 4.0 |
| P3 | 2024-08-10 Metro Świętokrzyska, Warszawa (cały peron M1) | CC0 |
| P1 | Alstom Metropolis, M1 Świętokrzyska | CC0 |
| P2 | Alstom Metropolis 98B, C11 Świętokrzyska, 2015-08-01 | CC BY-SA 4.0 |
| W1 | 2026 Warszawa Central Point, wejście do metra, 1 | CC0 |
| D, N | C11 D 01–10, C11 N 12–20 (zadaszenia w dzień i wieczorem) | CC BY-SA 4.0 |
| W | C11 W 22, 24, 27, 30, 34 (peron M2 i ściany) | CC BY-SA 4.0 |

## Wymiary

| | M1 (A14, 2001) | M2 (C11, 2015) | Źródło |
|---|---|---|---|
| Korpus | 156 × 20,1 m | 135 × 27 m (największa szerokość) | Wikipedia |
| Peron | wyspowy, 120,0 × 11,6 m | wyspowy, 120,9 × 12,0 m (Wikipedia: 127 × 12 m) | OSM |
| Środek peronu w grze (x, z) | 95,7, −456,6 | 207,3, −390,3 | OSM |
| Kierunek toru | 69,7° od osi x, lekko na skos do Marszałkowskiej | −18,4° od osi x, wzdłuż Świętokrzyskiej | OSM |
| Głębokość peronu | ok. 12 m | ok. 19 m | Wikipedia |
| Wysokość hali peronowej | 4 m | 4 m | Wikipedia |
| Słupy | jeden rząd na środku | 34 kielichowe w dwóch rzędach | Wikipedia |

- Wspólna antresola leży ok. 7 m pod ziemią. Zgadza się to z OSM: zejścia z ulicy mają 35–48 stopni.
- Tunele M1 biegną 3 m nad tunelami M2.
- Perony nie leżą jeden nad drugim, tylko tworzą literę L: południowy koniec M1 dochodzi do zachodniego końca M2.
- Tory na stacji są proste, więc nie trzeba łuku jak na stacji Centrum.

## Poziomy i połączenia

Proponowane wysokości: antresola −7,0, peron M1 −12,0, płyta pośrednia łącznika ok. −17, peron M2 −19,0. Podział między płytę a schody łącznika jest oszacowany z długości biegów.

- **Wejścia:** 9 numerowanych i windy z ulicy.

| Nr | Miejsce w grze (x, z) | Stopni | Nad ziemią |
|---|---|---|---|
| 1 | 175, −424 | 40 | zadaszenie „motyl” |
| 2 | 218, −409 | 42 | „motyl” |
| 3 | 230, −388 | brak danych | „motyl” |
| 4 | 215, −356 | brak danych | otwarte zejście |
| 5 | 168, −327 | 35 | „motyl” |
| 6 | 107, −339 | brak danych | „motyl” |
| 7 | 94, −385 | 48 | budynek Central Point |
| 8 | 126, −422 | brak danych | prawdopodobnie dawna niebieska tuba, od 2023 wymieniana na daszek w kształcie „M” (wniosek z położenia, bez zdjęcia) |
| 9 | 51, −496 | 42 | od strony ul. Zielnej |

- **Antresola → M1:** po jednym zestawie schodów stałych i ruchomych na obu końcach peronu, winda na południu.
- **Antresola → M2:** dwa szyby schodów ruchomych, na zachodzie i na wschodzie, oraz dwie windy.
- **Łącznik:** z południowego końca M1 trzy biegi schodów ruchomych na płytę między tunelami, potem schody stałe na zachodni koniec M2. Winda łączy antresolę, płytę i peron M2. Nie przechodzi się przez bramki.
- **Bramki:** trzy grupy przy zejściach na perony (kasowniki w OSM), hale odpraw M1 na północy i południu.

## Wygląd

| Miejsce | Co widać | Źródło |
|---|---|---|
| M1: kolory | ciemnozielona ściana zatorowa, granatowy sufit, fioletowe kratownice nad krawędzią peronu, wrzosowe drzwi i ławki z blachy perforowanej, biały pas z nazwą stacji przez całą ścianę, pionowe plakaty po trzy, czerwona osłona szyny prądowej | L1, L2, P3, Wikipedia |
| M1: słupy i ściany | grube okrągłe słupy w jasnozielonych pionowych płytkach; ściany czołowe w beżowofioletowych płytkach ze schodkowym wzorem zieleni i błękitu | L1, L2 |
| M1: światło | rzędy świetlówek nad krawędziami, lampy w kwadrat wokół każdego słupa | L1, P3, Wikipedia |
| M1: posadzka | jasny nakrapiany kamień z ciemnymi pasami w poprzek, żółta linia, guzki, czerwone strzałki do M2 | L1, L2 |
| Łącznik | czarny polerowany kamień, ukośne świetlówki, jasna posadzka, trzy biegi ruchome | L2–L4 |
| M2: sufit | żółty, falujący, z aluminiowych kratek; duże okrągłe wnęki podświetlone na żółto | W |
| M2: słupy | betonowe kielichy, u góry żółty podświetlony pierścień | W |
| M2: ściany | pomarańczowożółta emalia, na niej pas wielkich liter z nazwą stacji w czerni, czerwieni, bieli i żółci | W, P2 |
| M2: zejścia | tunel z mlecznych, prześwietlonych paneli, cztery biegi ruchome obok siebie | W |
| Antresola | ciemna kamienna posadzka, betonowe słupy z kielichem, chropowate pasy na suficie, czarny bazalt, szklane ścianki bramek z żółtym pasem, świecące ściany z ekranami | A1, A2 |
| Zadaszenia | żółtozielone szkło na stalowych rurach w kształcie „M”, żółta tarcza metra, kamienna rampa z tyłu | D, N |

**Prawa autorskie:** litery na ścianach M2 to dzieło Wojciecha Fangora, a ekrany pokazują cudze reklamy. Nie odrysowujemy ich. Na ścianach powstanie własny pas liter o podobnym charakterze, a na ekranach zmyślone reklamy z `src/data/grafiki.js`.

**Nie znalazłem:** rozstawu słupów M1, dokładnej rzędnej płyty łącznika, liczby bramek w grupach i obecnego wyglądu wejścia 8 po przebudowie.

## Co z kodu stacji Centrum da się użyć drugi raz

| Plik | Bez zmian | Trzeba zmienić |
|---|---|---|
| `levels.js`, `light.js`, `maska.js` | format kawałków, kolizje, schody, otwory | trzeci obszar światła (dziś `AREA` i `AREA2`) i dłuższy zasięg masek, bo stacja leży na północ od `AREA` |
| `metro-frame.js` | `rect`, `poly` | `P`, `ST`, `along`, `across` to stałe jednej stacji; potrzebna fabryka `rama({ x, z, kąt })` |
| `metro-mesh.js` | klocki, materiał, kody `K` | importuje ramę Centrum: rama jako parametr `Mesh3` |
| `metro-trains.js` | wagony, malowania, ludzie w środku | rama i wysokość szyn jako parametr |
| `metro-sim.js` | ruch pociągu, drzwi, windy, bramki | `TRACKS`, `FLAPS`, `LIFTS` i długość peronu z układu stacji, nie z importu; `current` trzyma jedną stację |
| `metro-people.js` | prowadzenie podróżnych | trasy i ruchome schody z układu stacji |
| `metro-print.js` | atlas tablic i reklam | drugi zestaw napisów; atlas może wymagać powiększenia |
| `metro-routes.js` | wzór zapisu tras | dane pisane od nowa |
| `metro-plan.js` | wzór zapisu | dane pisane od nowa: perony wyspowe zamiast bocznych |
| `metro-build.js` | `stairs()`, balustrady, bramki, automaty, windy | ściany, sufity i słupy od nowa (ok. 940 liczb wpisanych pod Centrum) |

Ramę i symulację Centrum czytają też `src/audio.js`, `src/audio/voices.js`, `src/audio/lektor.js`, `src/data/scenki.js`, `src/people/scenki-stoja.js`, `src/skate/rails.js` i `src/underground/render.js`. Dotychczasowe eksporty muszą więc zostać, a nowa stacja dochodzi obok.

Zadaszenia wejść 1, 2, 3, 5 i 6 już stoją (`SHEDS` w `landmarks/metro-centrum.js`). Zmienić trzeba tylko to, co jest pod nimi.

## Osie i układ nowej stacji w kodzie

Rama to układ `s` (wzdłuż torów) i `t` (w bok). Tworzy ją `lineFrame(x, z, kąt)` dla stacji prostej albo `arcFrame(…)` dla łuku, oba w `metro-frame.js`.

| Stacja | Rama | s rośnie | t rośnie | Peron |
|---|---|---|---|---|
| M1 | `lineFrame(95.7, -456.6, 69.7)` | na południe | na wschód | s od −60 do 60, t od −5,8 do 5,8 |
| M2 | `lineFrame(207.3, -390.3, -18.4)` | na wschód | na północ | s od −60,45 do 60,45, t od −6 do 6 |

- **Siatki:** `new Mesh3(rama)`, `new Prints(rama)`, `stationMaterial(rama)`. Wszystkie stacje dzielą jeden program shadera.
- **Pociągi:** `new Trains(grupa, { frame, rail })`, gdzie `rail` to wysokość główki szyny.
- **Symulacja:** `new MetroSim(układ)`. Wzór układu to `CENTRUM` w `metro-sim.js`:
  - `tracks`: lista `{ dir, t, side, to, shift }`. `dir` to kierunek jazdy wzdłuż s, `shift` przesuwa rozkład w sekundach.
  - `side` mówi, po której stronie toru jest peron (1 = większe t). **Przy peronie wyspowym trzeba je podać**, inaczej drzwi otworzą się od strony ściany.
  - `stop`: s środka stojącego składu; `flaps` i `lifts`: jak w `metro-plan.js`; `types` i `share`: typy składów i progi losowania.
  - `deep` i `low`: wysokości, poniżej których czuć podmuch pociągu.
- **Bramki i windy:** `machines(sim, put)` w `metro-view.js` rysuje je z układu.
- Bez parametru wszystko liczy dla stacji Centrum. `current.sim` nadal oznacza Centrum, bo czyta je dźwięk.

## Podział budowy

1. **Rama i symulacja dla wielu stacji: gotowe.** Stacja Centrum po zmianie jest identyczna co do wierzchołka i ruchu.
2. **Bryła antresoli i 9 wejść.** Posadzki, ściany, schody, windy, kolizje, otwory w ziemi, światło. Da się zejść i przejść pod skrzyżowaniem.
3. **Peron M2 i zejścia.** Sufit, słupy, ściany z własnym pasem liter, prześwietlone tunele, pociągi M2.
4. **Peron M1.** Zieleń, granat, wrzos, kratownice, pociągi M1.
5. **Łącznik M1–M2 i winda.**
6. **Podróżni, bramki, tablice, lokale, dźwięk i komunikaty.** Trasy obu linii i przesiadki.
7. **Testy i wydajność.** Podziemia rysują się tylko pod ziemią, a z obu stacji naraz tylko ta, przy której jest gracz.

Części 3 i 4 można robić równolegle po skończeniu 1 i 2.
