# Drzewa z otwartych danych Warszawy

`drzewa-miasto.json`: 589 drzew w granicach mapy (`AREA.bbox`), 25 gatunków. Budowanie: `node scripts/drzewa/miasto.mjs <folder ze stronami API>`.

- **Źródło:** Miasto Stołeczne Warszawa, serwis „Otwarte dane po warszawsku”, http://api.um.warszawa.pl, zbiór „Drzewa” (`ed6217dd-c8d0-4f7b-8bed-3b7eb81a95ba`), dzielnica Śródmieście, 8142 rekordy.
- **Warunki użycia:** serwis podaje, że dane są materiałami urzędowymi, niechronionymi prawem autorskim, i można z nich swobodnie korzystać. Trzeba podać źródło, adres serwisu oraz datę wytworzenia i pozyskania. Miasto zastrzega, że dane mogą być nieaktualne lub zawierać błędy.
- **Data wytworzenia:** pomiary w granicach mapy z 2013 roku (jeden z 2014). **Data pozyskania:** 2026-12-27.
- **Zmiany:** wybrane pola, przeliczenie na współrzędne gry, odrzucone obwody pnia od 700 cm wzwyż.

## Pola

`x`, `z` w metrach gry; `gatunek` to numer w `gatunki` (nazwa polska i łacińska); wysokość w m; obwód najgrubszego pnia w cm; liczba podanych pni; średnica korony w m; rok pomiaru.

## Ograniczenia

- Zbiór jest niepełny: w grze stoi 3316 drzew, a w danych miasta jest 589. Nie wolno na jego podstawie usuwać drzew z gry.
- Wymiary są z 2013 roku, więc młode drzewa są dziś większe, a część mogła zniknąć.
- Fragment mapy poza Śródmieściem nie jest objęty.
