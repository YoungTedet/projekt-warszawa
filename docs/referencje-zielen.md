# Referencje: zieleń kwartału

Zdjęcia i artykuły służyły tylko do oglądania. Liście i kora z bliska pochodzą z tekstur na wolnych licencjach ([tekstury.md](tekstury.md)), a dalsze drzewa i trawa powstają w kodzie.

## Obejrzane zdjęcia (Wikimedia Commons)

- „2021 Warszawa Park Świętokrzyski, fontanna, 1.jpg”: kamienna cembrowina, dysze przy brzegu, środkowy pióropusz, dojrzałe drzewa.
- „2021 Warszawa Park Świętokrzyski, fontanna, 2.jpg” i „…, 3.jpg”: kamienne łby na cembrowinie, zwarta struga przy paszczy, oliwkowa woda z widocznym dnem, spoiny granitu. Liczba łbów (12) w modelu jest oszacowana.
- „Park Świętokrzyski - panoramio (1).jpg”: jasny kamienny krąg, rzeźbione głowy tryskające do środka, wiele pni w cieniu.

Nie udało się otworzyć: „2025 Warszawa widok z Varso na park Świętokrzyski, 1.jpg” i „Świętokrzyski Park Warszawa 01.jpg”.

## Gatunki

- OpenStreetMap (© OpenStreetMap contributors): 44 glediczje bezcierniowe i 8 wiśni w okolicy placu Centralnego, 60 drzew iglastych, część rabat i krzewów. Położenia są wpisane w `KNOWN` w `trees.js` i `flowers.js`.
- whitemad.pl, przebudowa al. Jana Pawła II: 99 drzew, m.in. platany, klony, jarzęby, czeremchy.
- Raport ZDM „Zielona Świętokrzyska”: propozycje m.in. lipy srebrzystej 'Varsaviensis', czereśni ptasiej, brzóz i krzewów.
- Marszałkowska: 44 lipy srebrzyste między Królewską a Świętokrzyską (z opisu w wynikach wyszukiwania, bez otwarcia źródła).

## Gatunki z pomiaru miasta

Źródło: Miasto Stołeczne Warszawa, serwis „Otwarte dane po warszawsku”, <http://api.um.warszawa.pl>, zbiór „Drzewa”, pomiary z 2013 roku, pozyskano 27.12.2026. Warunki i ograniczenia: `scripts/drzewa/drzewa-miasto.md`. Miasto zastrzega, że dane mogą być nieaktualne.

- 589 drzew w granicach mapy. Drzewo w grze dostaje ich gatunek, gdy stoi najwyżej 3 m od zmierzonego i nie ma gatunku z OpenStreetMap: tak jest dla 278 drzew. Najwięcej jest lip i platanów; trzynaście zmierzonych miłorzębów stoi w jednym rzędzie w północno-zachodnim rogu mapy.
- Plac Centralny (95 m wokół środka) jest pominięty, bo powstał po pomiarze.
- Niczego nie dosadzamy i nie usuwamy. Po zmianie danych: `node scripts/drzewa/gatunki.mjs`, który zapisuje `src/data/drzewa-gatunki.js`.

## Połowa września

Barwy i rozkład są przyjęte, nie odwzorowane z konkretnego zdjęcia. Większość liści jest zielona, wyraźnie żółknie ok. 21% drzew. Udział zależy od gatunku (`fall` w `SPECIES`): lipa 27%, kasztanowiec 28%, klon 18%, jesion i topola 16%, platan i dąb 4%, miłorząb 55%. Liście żółkną kępami, od wierzchołka i końców gałęzi. Położenie liści na ziemi też jest wymyślone.

## Przyjęte bez źródła

Gatunki w Parku Świętokrzyskim i w Al. Jerozolimskich, wiek i wysokość poszczególnych drzew, przedepty (`TREADS` w `grass.js`), większość rabat przy ulicach.
