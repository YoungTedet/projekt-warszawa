# Ludzie w mieście

Każda osoba w grze (przechodnie, siedzący, pasażerowie, rowerzyści, pracownicy, scenki, skaterzy i postać gracza) pochodzi z obsady 296 postaci (238 z Przymiarki-15 i 58 dołożonych później): M001–M200 z szafy Przymiarki i 38 osobnych projektów (litery A–H). Przygotował je ChatGPT na zlecenie Tadeusza, na bazie ciał MakeHuman (CC0). Osobę rozpoznajemy po ID, bo imiona się powtarzają.

## Od Przymiarki do gry

Przymiarka składa osobę na żywo i upraszcza ją do 15 000 trójkątów. Na MacBooku M2 Max trwa to 0,4–0,8 s na osobę i zajmuje 3–9 MB pamięci, więc w tłumie zacinałoby grę. Dlatego robimy to raz, poza grą, tą samą funkcją `createCityCast({ baseURL, residents, triangleBudget: 15000 })`, a gra pobiera gotowe siatki.

- `scripts/miasto.mjs` i `scripts/miasto/` – składanie osób, przeliczenie na 16 kości gry, cztery poziomy szczegółów, wspólne obrazy KTX2. Wymaga folderu `web` Przymiarki-15 (`PRZYMIARKA=…`), którego nie ma w repozytorium. Kolejne kroki opisuje nagłówek pliku.
- Gracz (`S01`, `GRACZ_WPIS` w `src/people/gracz-spis.js`) jest poza listą 238 osób. Składa się z pięciu modeli ze Sketchfaba na CC BY 4.0: głowa z „Free/Realistic Male Character Model” (Leo_3D), włosy z „Curly Hair 2 – Angel” (CT Reed), buty „Skate Shoes” (SKMT), „JNCO Twin Cannon Baggy Jeans” (Roman Demichev), „Modern Denim Jacket” (OsvaldoOrtega). Dłonie, koszulka, oczy i słuchawki są z MakeHuman (CC0), bo palce zgina shader według stawów tej dłoni. Szkielet i wagi: przeniesione z poprzedniej postaci. Zmiany: głowa wyprostowana, włosy przyciemnione, kurtka rozpięta i przebarwiona na szarobrązową, dżinsy na brązowe, pasek z poprzedniej postaci, krok dżinsów podniesiony, znaki firmowe zamalowane.
- Składanie gracza: `scripts/miasto/s01/` w kolejności `pomiar.py` (Blender, pobrane GLB → tablice), `sklad.py`, `pakuj.py` (używa `scripts/miasto/lzej.mjs`), `ktx.mjs`; podgląd na procesorze `pokaz.py`, zdjęcia w grze `zdjecia.mjs`. Ścieżki w skryptach wskazują folder roboczy, pobrane pliki są poza repozytorium. Wersje: `S01.dat` 82,6 tys. trójkątów, `S01-1.dat` 30,6 tys., `S01-2.dat` 12,7 tys.; wszystkie mają te same obrazy `t430–t451`. Poprzedni przepis (`gracz.json`, `gracz.mjs`) zostaje, bo nowy bierze z niego dłonie i wagi.
- Trzy osoby dołożone później: Wei (I01) i Mei (I02), ok. 25 lat, oraz Guo (I03), ok. 70 lat. Twarze są wymyślone. Przepis: `scripts/miasto/nowi.json`, części i fryzury z tej samej szafy. Kształt głowy przesuwa `scripts/miasto/twarz.mjs` o różnicę między celami MakeHuman/MPFB `caucasian-*` i `asian-*` (plus `eye-epicanthus-in`), autorzy: MakeHuman Community, licencja CC0. Potrzebny folder `src` wtyczki MPFB (`MPFB=…`).
- 55 osób ze zdjęć z Pinteresta (A04–D13 i dziadkowie G03–H25), których wcześniej nie było w grze. Ze zdjęć wzięte są tylko strój, kolory, fryzura i sylwetka; twarze są wymyślone (mieszanki głów z szafy). Przepisy w `nowi.json`, pole `spis` podaje styl, rolę i wiek w grze. Zasady, które wyszły w praniu: pod chustką `H08-head` włosy `none`, pod czapką przylegające (`buzz`, `pony` z małą objętością), pod kurtkę cienka koszulka (`C02-top`, `A01-top`), bo grube przebijają. Fartuch odsuwa przed spódnicę `fartuch()` w `osoba.mjs`.
- Nowa osoba do gotowego miasta: wpis w `nowi.json`, krok `osoby` i `pakuj --od <obrazy miasta bez nowych>` w osobnym folderze, potem `scripts/miasto/dolacz.mjs` (dopisuje na końcu, pozostałych osób nie zmienia), `scripts/miasto/spis-nowi.mjs` (dopisuje do `obsada-spis.js`) i `scripts/grubosc.mjs`. Opcje `--miasto <folder z warstwy/> --opis <warstwy.json>` przy pakowaniu biorą tkaniny, które miasto już ma (`wspolne.mjs`), zamiast dokładać nowe obrazy. Obrazy nowych osób to `m/n<nr>.ktx2`.
- Przebranie osoby: `node scripts/miasto.mjs --przebierz M012 góra=A01-top dół=basic-jogger#335577 …` (ok. 24 s). W działającej grze stroju zmienić się nie da.
- `node scripts/grubosc.mjs` → `src/people/grubosc.js` – grubość ubrania dla upadków i siadania. Uruchom po każdej zmianie plików osób.
- `node scripts/rowery-dane.mjs` → `src/people/rowery-dane.js` – pięć rowerów z właścicielami: Pola D09, Ala D10, Rysiek D14, Kaj D15, Witek B07.

Gotowe pliki są w `public/miasto`: `miasto.dat` (dalsze poziomy wszystkich osób), `m/<ID>.dat` (najdokładniejszy poziom, pobierany dopiero blisko gracza), `m/t<nr>.ktx2` (obrazy wspólne dla wielu osób), `rowery.dat`.

| Poziom | Trójkąty (średnio) | Do ilu metrów (×zasięg z ustawień) |
|---|---|---|
| 0 | 14 900 | 7,2 |
| 1 | 4 000 | 20 |
| 2 | 1 200 | 52 |
| 3 | 600 | dalej |

## W kodzie

- `src/people/obsada-spis.js` (generowany) – lista osób: ID, wiek, styl, rola, skala, rzeczy. `obsada.js` – kto gra którą rolę (`STALI`, `GRACZ`, style dla typów z `typy.js`). Osoba nie powtarza się w pobliżu, dopóki wystarcza pasujących.
- `src/people/miasto.js` – wczytywanie i rysowanie: jedna geometria i jedno `WEBGL_multi_draw` dla całego tłumu, 32 miejsca na najdokładniejszy poziom. `gracz()` daje jedną osobę sterowaną pozą z kodu.
- `human.js` rysuje już tylko cienie pod butami i rzeczy w dłoniach (`rzeczy-siatka.js`). Czapki, słuchawki, torba kurierska i okulary z projektów są częścią siatki osoby (pole `ma`), więc nie dokładaj ich drugi raz.
- Ręce w plikach są odwiedzione o `KAT` = 0,42 rad, a w `rig.js` opuszczone: punkty rąk przelicza `opusc()`.
- `npm run test:obsada` pilnuje, że jest 238 różnych osób, że pliki mieszczą się w limitach i że w grze ani w wydaniu nie ma dawnych modeli.

## Archiwum

`archiwum/ludzie` przechowuje dawne postacie: generator sylwetek, Microsoft Rocketbox, 219 zestawów z szafy i jedenastkę z Przymiarki-05. Vite nie dołącza tego folderu do wydania. Źródła i licencje: `archiwum/ludzie/docs`.

## Zmiana względem paczki

Koszulka KRZYWO (obraz `t172`, siedem osób: M016, M051, M091, M100, M108, M174, B11) miała na plecach wielki czarny krzyż na czerwonym tle. Został sam pas z napisem (`scripts/miasto/krzywo.py`), oryginał jest w `archiwum/ludzie/public`. Po ponownym wypaleniu obrazów trzeba to powtórzyć.

## Znane drobiazgi

Zgłoszone przez autora paczki: szew między spodniami a kurtką u M073, tył M023 w biegu, ok. 1 mm² skóry przebijającej u M036.

## Licencje

MakeHuman (CC0), meshoptimizer (MIT), three.js (MIT): `docs/licencje/miasto-*`, a dla gracza `public/miasto/licencje.txt`. Znaki i napisy na ubraniach są zmyślone.
