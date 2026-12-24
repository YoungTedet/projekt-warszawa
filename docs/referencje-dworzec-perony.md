# Dworzec Centralny: galeria i perony

Osie hali: u na wschód, v na południe, w metrach, środek i obrót z `HALL` w `src/landmarks/dworzec-hala.js`. Dane w grze: `src/underground/dworzec-plan.js`.

## Źródła

- OpenStreetMap (ODbL): perony, tory, schody, galerie, ławki i kosze z tagami `railway`, `highway=steps`, `conveying`, `level`.
- Wikipedia, „Warszawa Centralna”: cztery perony wyspowe, osiem krawędzi, długość ok. 400 m.
- Wikimedia Commons, tylko do oglądania: „Platforms at Warszawa Centralna railway station, Warsaw, 2022”, „Warszawa Centralna-galeria północna”, „Warszawa Centralna-galeria wschodnia”, „2025 Warszawa tunel średnicowy z Dworca Centralnego, 1”, „Platform 2 3 Warszawa Centralna train station”, „Warsaw Central railway station (27th March 2025)”, „Warszawa centralna platforms november 2018 001” i „002”, „Pasażerowie na peronie 4 Dworzec Centralny 2018”, „Peron 3 Dworzec Centralny w Warszawie”.

## Układ z OSM

| Element | Położenie |
|---|---|
| Poziomy | galeria −1, perony i tory −2 |
| Peron 1, 2, 3, 4 | v ≈ 31,5; 10,5; −10,5; −31,5 (numery od południa) |
| Tory 1–8 pośrodku | v ≈ 2,9; −2,7; 18,3; −18,1; 23,9; −23,8; 39,2; −39,1 |
| Długość peronów | u od −239,6 do 149,6, czyli ok. 390 m |
| Schody z hali | 13 stopni, spocznik, 16 stopni; u od −11,4 do −21,5, v ≈ 0 |
| Schody ruchome z hali | v ≈ ±6,9; południowe w górę, północne w dół |
| Galeria środkowa | u = −29,5, v od −51,6 do 40,2 |
| Schody ruchome na perony | u od −20,5 (góra) do −10,4 (dół), po dwa pasy na peron |

## Ze zdjęć

- Perony: jasny granit, żółta linia, pas guzków, listwy dotykowe, listwowy sufit z rzędami świetlówek i ciemną szczeliną pośrodku, ciemny strop nad torami, granatowe betonowe słupy między torami zwężające się ku dołowi, granatowe tablice.
- Galeria: gładki biały sufit ze świecącym pasem, okrągłe oprawy, granitowa posadzka, szklane witryny.

## Przyjęte, bez źródła

- Wysokości: galeria −4,0 m, peron −9,4 m, sufit galerii −1,0 m, sufit peronów −4,9 m, główka szyny −10,16 m.
- Szerokość galerii 9,2 m, odległość krawędzi od osi toru 1,72 m, rozstaw słupów 6 m.
- Miejsca tablic, godziny, pociągi i lokale są wymyślone.

## Czego brakuje

Galerie wschodnia, zachodnia, północna i południowa, windy, schody stałe i pochylnie na perony, podróżni.

## Pociągi (zmyślone)

Trzy składy w `src/underground/dworzec-pociagi.js`: zespół ekspresowy z opływowym czołem, lokomotywa z siedmioma wagonami i czterowagonowy zespół regionalny. Przewoźnicy to parodie: PKaPe Interkicia i Koleje Mazowszanki. Tory nieparzyste prowadzą na wschód, parzyste na zachód (ruch prawostronny), kierunki relacji są prawdziwe, a numery, godziny i odstęp 5 minut na tor zmyślone.

## Podróżni i tablice (zmyślone)

Liczba osób, trasy, bagaż, godziny i opóźnienia (ok. co ósmy kurs, 5–20 min) są wymyślone. Tablice w hali, słupki i ekrany na peronach czytają ten sam rozkład z `src/underground/dworzec-ruch.js`. Podróżni wchodzą czterema wejściami hali, a na perony jadą środkowymi schodami ruchomymi, bo tylko te są zbudowane.
