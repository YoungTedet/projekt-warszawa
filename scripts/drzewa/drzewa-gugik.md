# Drzewa ze skanu lotniczego GUGiK

- Źródło: Główny Urząd Geodezji i Kartografii, „Modele 3D drzew LoD1”, powiat 1465, wydanie 2023, licencja CC BY 4.0. Skan w granicach mapy jest z 5.09.2023.
- Pliki: `1465_N-34-138-B-d-2-2-4`, `…-2-4-2`, `1465_N-34-139-A-c-1-1-3`, `…-1-3-1` z archiwum `https://opendata.geoportal.gov.pl/InneDane/Drzewa3D/LOD1/2023/14/1465.zip`. Suma kontrolna CRC każdego się zgadza. Surowe pliki leżą poza gitem.
- `drzewa-gugik.json`: 4526 drzew, każde jako `[x, z, wysokość w m, teren w m n.p.m.]` w układzie gry. Zbudowane przez `gugik.py`.
- Zmiany względem oryginału: tylko środek i wysokość, przeliczone z EPSG:2180, obcięte do bboxa, bez 12 powtórzeń na stykach arkuszy.

Skan nie zna gatunków, a korona z modelu to umowny wielokąt. 43 punkty wypadają wewnątrz obrysów budynków wyższych niż 6 m, więc trzeba je pominąć. Drzewa mogły zniknąć lub dojść po 2023 roku.
W grze: `scripts/drzewa/dosadz.mjs` robi z tego `src/data/drzewa-skan.js` (1353 zmierzone wysokości drzew z OSM i 1061 brakujących drzew od 5 m wzwyż, każde sprawdzone wobec jezdni, budynków i alejek, przesunięte najwyżej o 1,8 m). `src/data/drzewa.js` dosadza je w `applyLandmarks` i podaje wysokość do `trees.js`. `city.json` zostaje bez zmian.
