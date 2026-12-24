# Ulice okalające kwartał: źródła i uproszczenia

Al. Jana Pawła II, Marszałkowska, Świętokrzyska i Al. Jerozolimskie, obie strony. Zdjęcia służyły tylko do oglądania; żadne nie trafiło do aplikacji. Nie korzystano z Google Maps ani Street View.

## Źródła (nazwy plików w Wikimedia Commons)

- Al. Jerozolimskie 47–63: `47 Jerozolimskie Avenues in Warsaw, 2021.jpg`, `49 Jerozolimskie Avenues in Warsaw, 2021.jpg`, `Kamienica Wilhelma Rakmana w Warszawie 2022.jpg`, `Kamienica Franciszka Łapińskiego w Warszawie 2023.jpg`, `Al jerozol 59.jpg`, `Aleje Jerozolimskie 61-63.jpg`, `Kamienice, al.Jerozolimskie 59, 61, 63, Warszawa, 2015.JPG`, `McDonalds opening, Al. Jerozolimskie 61, Emili Plater Street, Warsaw, 2026.jpg`, `Plater przy jerozolimskich.jpg`
- Al. Jerozolimskie 83–95: `Dom przy Alejach Jerozolimskich 87 w Warszawie 2023.jpg`, `Aleje Jerozlimskie 87 w Warszawie.jpg`, `Aleje Jerozolimskie 89 91.jpg`, `Biurowiec Nowogrodzka Square od strony Alej Jerozolimskich 2025.jpg`, `Nowogrodzka square pasaż.jpg`, `Biurowiec Central Tower w Warszawie 2022.jpg`, `2022 Warszawa widok z PKiN na Orco Tower, 1.jpg`
- Świętokrzyska: `2025 Warszawa widok z Varso na Świętokrzyską, 35.jpg`, `35 Świętokrzyska Street, Warsaw (McDonald's building).jpg`, `Świętokrzyska 14-18, Warsaw, September 2025.jpg`, `Świętokrzyska 20 2024.jpg`, `16 Świętokrzyska Street in Warsaw, BYD dealership, 2026.jpg`, `Dom przy ulicy Świętokrzyskiej 14 w Warszawie 2026.jpg`, `Ganek poczty głównej.jpg`, `Pseudokapitel poczta główna.jpg`, `Centrum Jasna w Warszawie.jpg`, `Budynek przy ul. Jasnej 14-16 w Warszawie 2026.jpg`
- Marszałkowska: `Dom przy ul. Marszałkowskiej 140 w Warszawie 2024.jpg`, `Marszałkowska 140.jpg`, `Marszałkowska 104-122, Warsaw.jpg`, `Marszałkowska, Centrum, Warsaw, February 2025.jpg`, `Budynek przy ulicy Marszałkowskiej 89 w Warszawie 2026.jpg`, `Warsaw, Marszalkowska 89, Volvo Car Warszawa.jpg`, `Budynek przy ul. Marszałkowskiej 82 w Warszawie 2023.jpg`, `Marszałkowska 85 and 87.jpg`, `Renovation of 84-92 Marszałkowska Street in Warsaw.jpg`, `BOS Bank, Marszałkowska 78-80, Warsaw, 1.jpg`, `M76 warszawa.jpg`
- Al. Jana Pawła II: `Biurowiec al. Jana Pawła II 13 w Warszawie 2022.jpg`, `18 Jana Pawla II Avenue Warsaw 2024.jpg`, `Atrium garden i westin 2023.jpg`, `Biurowiec atrium 1 2023.jpg`, `Kamienica Lejba Osnosa w Warszawie 2026.jpg`
- Warsaw Towers (Sienna 39): zdjęcia na stronie zarządcy, caimmo.com, „Warsaw Towers”.

Z OpenStreetMap: obrysy, wysokości i piętra (jeśli podane), kolory tam, gdzie nie ma wpisu w `KNOWN`, położenie prawdziwych lokali (pod zmyślonymi nazwami).

## Przybliżone

- Wysokości pięter, gzymsów, szczytów i wieżyczek oraz rozstaw wykuszy: ocenione ze zdjęć na oko. Kolory ocenione z fotografii w różnym świetle.
- Al. Jerozolimskie 47: iglica 9 m z OSM skrócona do niskiej latarni. Nr 61: dach płaski zamiast dwuspadowego. Nr 83: przyziemie, którego nie ma w OSM, dopełnione tą samą bryłą.
- Poczta Główna: pięć kolumn, głowice uproszczone. Marszałkowska 136 i 140: wieże z loggią, liczba arkad przyjęta.
- Biurowiec obok Marszałkowskiej 89, tylne skrzydła przy al. Jana Pawła II 17 i 19: podział brył z OSM, elewacja uogólniona.
- Warsaw Towers: krzywizna i spadek daszku na dachu; szyld pominięty.

## Wymyślone

- Nazwy, szyldy, plakaty i wnętrza wszystkich lokali. W ciągach z `ROWS` (`data/shops.js`) wymyślone są też liczba i szerokość witryn.
- Obraz na tablicy reklamowej na dachu Al. Jerozolimskich 59.

## Dachy spadziste bez `roof:height`

OSM podaje dla nich tylko piętra, a normalizacja mieściła dach w wysokości pięter, więc budynek tracił ostatnie piętra. Teraz wysokość dachu dochodzi do wysokości z pięter. Wysokości wpisane wprost (`height`, `KNOWN.h`) się nie zmieniły.
