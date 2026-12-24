# Referencje: pojazdy

Zdjęcia służyły tylko do oglądania. W projekcie nie ma pobranych plików, znaków producentów ani przewoźników. Modele i rysunki powstają w kodzie.

## Tramwaje

- Wikimedia Commons, „2021 Warszawa Światowida, tramwaj Hyundai Rotem 140N na linii 17”: https://commons.wikimedia.org/wiki/File:2021_Warszawa_%C5%9Awiatowida,_tramwaj_Hyundai_Rotem_140N_na_linii_17.jpg
- „Ulica Jurija Gagarina w Warszawie 2026”: https://commons.wikimedia.org/wiki/File:Ulica_Jurija_Gagarina_w_Warszawie_2026.jpg
- „Pesa 120N 3114, tram line 35, Warsaw, 2021”: https://commons.wikimedia.org/wiki/File:Pesa_120N_3114,_tram_line_35,_Warsaw,_2021.jpg
- „Tramwaj 105Na 1228+1227 Aleje Jerozolimskie Warszawa”: https://commons.wikimedia.org/wiki/File:Tramwaj_105Na_1228%2B1227_Aleje_Jerozolimskie_Warszawa.jpg
- „Tramwaj 105Na 1100+1101 Marszałkowska Warszawa”: https://commons.wikimedia.org/wiki/File:Tramwaj_105Na_1100%2B1101_Marsza%C5%82kowska_Warszawa.jpg
- Stan taboru: https://pl.wikipedia.org/wiki/Tramwaje_w_Warszawie i https://en.wikipedia.org/wiki/Trams_in_Warsaw
- Użyte: trzy sylwetki. Dwie niskopodłogowe pięcioczłonowe (`rotem`: owalna szyba i ciemny „uśmiech”; `swing`: ostro ścięte czoło, ukośne reflektory, czarna listwa) i skład dwóch wagonów wysokopodłogowych (`old`: czarny pas okien, czerwony fartuch, czworo drzwi tylko po prawej, pionowe lampy tylne, pantograf na każdym wagonie).
- Uproszczone: człony po 6,3 m i wagon 13,5 m oszacowane ze zdjęć, człony środkowe obu niskopodłogowych są wspólne, numery taborowe zmyślone, udział typów (1 : 2 : 1) przybliżony.

## Autobusy

- „Solaris Urbino 18 IV FL CNG (MZA Warszawa)”: https://commons.wikimedia.org/wiki/File:Solaris_Urbino_18_IV_FL_CNG(MZA_Warszawa).jpg
- „Solaris Urbino 12 IV MZA”: https://commons.wikimedia.org/wiki/File:Solaris_Urbino_12_IV_MZA.jpg
- Użyte: żółta góra i pas pod oknami, czerwony dół, czarny pas okien i drzwi. Krótki elektryczny ma wysoką obudowę baterii, żółte łuki nad kołami i zielone tablice.
- Uproszczone: układ drzwi, wymiary i podział linii na krótkie i przegubowe są przybliżone.

## Linie, kierunki i przystanki

- Relacje tras i słupki przystanków z OpenStreetMap (© autorzy OpenStreetMap, ODbL), odczyt przez Overpass 24.12.2026; wynik w `src/traffic/lines.js`.
- Marszałkowska: tramwaje 4, 15, 16, 18. Al. Jerozolimskie: 7, 9, 22, 24, 25. Al. Jana Pawła II: 17, 19, 33, od Prostej także 10 i 11.
- Linia wynika z ulicy i kierunku jazdy. Pojazd w symulacji nie jedzie całą trasą, więc poza wzrokiem gracza może zmienić numer.

## Samochody

- „Ulica Marszałkowska przy placu Unii Lubelskiej 2021” i „Aleje Jerozolimskie w Warszawie na wysokości ul. Szczęśliwickiej 2021” (Wikimedia Commons), tło zdjęcia z ul. Gagarina oraz `referencje-film.md`.
- Popularność nadwozi: artykuły o rejestracjach w Polsce w 2025 r. (auto-swiat.pl, otomoto.pl); wśród najczęstszych nowych aut przeważają SUV-y. Kolory: zestawienie BASF za 2025 r. dla całego świata (biały 33%, czarny 23%, szary 19%, srebrny 8%).
- Osiem nadwozi to wymyślone zarysy o proporcjach swoich klas, bez pierwowzoru konkretnego modelu. Udziały typów i barw dla Warszawy są oszacowane, bo nie znaleziono takich danych.
- Numery rejestracyjne, numery boczne taksówek i firmy na dostawczych (Malwa, Raz-Dwa i inne) są zmyślone.

## Drzwi i pasażerowie

- Położenia drzwi, wysokości podłogi i liczby miejsc są w `src/traffic/doors.js`. Miejsca (26 w krótkim autobusie, 36 w przegubowym, 54–56 w tramwaju) wynikają z układu foteli w `crew.js`, nie z danych producentów; prawdziwe pojazdy mieszczą więcej osób.
- Czas postoju (8–14 s) i najdłuższe czekanie na pieszych (25 s) są dobrane, nie zmierzone.
