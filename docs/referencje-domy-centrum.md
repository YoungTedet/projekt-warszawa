# Domy Towarowe Centrum (Wars, Sawa, Junior): najemcy i reklamy

Stan na 24.12.2026. Nie korzystaliśmy z Google Maps ani Street View. Dane gry: `src/data/domy-centrum.js`, rysowanie: `src/landmarks/decor/marszalkowska.js`, test: `npm run test:domy`.

## Najemcy

Kolumna „Pewność": **pewne** = lokal potwierdza OSM oraz strona obiektu lub prasa; **przybliżone** = wiemy, w którym budynku, ale miejsce na ścianie jest ustawione na oko.
Oś u biegnie na południe wzdłuż Marszałkowskiej (metry, jak `STREET`).

| Budynek | Prawdziwy najemca | Branża | W grze | u | Pewność |
|---|---|---|---|---|---|
| Junior | CCC (poziom +1) | buty | ĆĆĆ | −92 | pewne; wejście wspólne z eobuwie, w grze dwa osobne |
| Junior | eobuwie (poziom 0) | buty | ojobuwie | −84 | pewne |
| Junior | Worldbox (poziom −1) | moda uliczna | WÓRBOX | −74 | pewne |
| Junior | Luca | piekarnia | Lukier | −53 | pewne |
| Junior | Uniqlo | odzież | UNIKŁO | −40 | pewne |
| Junior | Mango | moda damska | MANKO | −13 | pewne |
| Sawa | Flying Tiger | drobiazgi | Swimming Elephant | 35 | pewne |
| Sawa | Luca | piekarnia | Lukier | 50 | przybliżone (otwarcie w październiku 2026) |
| Sawa | Rituals | kosmetyki | Rutyna | 62 | pewne |
| Sawa | HalfPrice | odzież z przecen | FullPrice | 90 | pewne |
| Sawa | adidas | sport | adi | 118 | pewne |
| Sawa | Kołacz na Okrągło (pasaż) | wypieki | Kołacz na Kwadrat | 128 | przybliżone (dane z 2024 r.) |
| Wars | TK Maxx | odzież z przecen | TK Loww | 139 | pewne; litery na łączniku nad przejściem |
| Wars | Paytion (pasaż) | kantor | Kantor Pajton | 139 | w OSM oznaczony jako chwilowo nieczynny |
| Wars | Boardriders | surfing, deska, narty | Bobrajders | 174 | pewne |
| Wars | Popeyes | kurczaki | Popasy | 216 | pewne |
| Wars | Żabka (od Widok i pasażu) | sklep osiedlowy | Ropucha | 230 | pewne |

Lokal przy u ≈ 155 stał pusty, więc w grze nie ma tam szyldu ani reklamy.

## Reklamy na elewacji

Według zdjęć z października 2025 i lipca 2026:

- Szyby pięter mają pojedyncze plansze na całą wysokość przeszklenia (ok. 10,6 m), szerokie na ok. 8 m. Większość to znak na gładkim tle, część to zdjęcie.
- Sawa: trzy plansze. Wars: trzy plansze. W grze stoją w tych samych miejscach z dokładnością do kilku metrów.
- Junior: pewne są dwie na południowym końcu; dwie północne są **przybliżone**.
- Narożnik Warsa przy Widok: duży podwójny obraz na bocznej ścianie. W grze są tam dwa obrazy po 12 m.
- Nadbudowa Warsa: jasny pas z małymi znakami. W grze dwa znaki od Marszałkowskiej; znaków od Widok nie odtworzyliśmy.
- Podcień: szyldy prostopadłe do ściany, litery nad drzwiami, ekrany wiszące przy krawędzi. W grze jest jeden ekran, w Juniorze.

Grafik i układu prawdziwych kampanii nie kopiujemy.

## Źródła

- Strona obiektu, karty najemców: https://warssawajunior.gcity.pl/najemca/
- CCC, eobuwie i Worldbox w miejscu Zary: https://nowawarszawa.pl/grupa-ccc-zamiast-zary-w-wars-sawa-junior/ oraz https://www.dlahandlu.pl/nonfood/nowosc-w-centrum-warszawy-takiego-sklepu-jeszcze-tu-nie-bylo,167738.html
- TK Maxx, 25.09.2026: https://www.propertynews.pl/centra-handlowe/nowy-handlowy-gigant-w-centrum-warszawy-od-dzisiaj-jest-najwiekszy-w-europie,201719.html
- Popeyes: https://nowawarszawa.pl/nowy-najemca-kultowego-lokalu-w-wars-sawa-junior-powstanie-tu-najwiekszy-popeyes-w-europie-srodkowo-wschodniej/
- Luca w Sawie: https://omnichannelnews.pl/2026/10/27/luca-wzmacnia-obecnosc-w-sercu-stolicy/
- Żabka: https://fashionbiznes.pl/zamiast-kultowego-hm-bedzie-dwupoziomowa-zabka-zaskakujaca-zmiana-na-marszalkowskiej/
- Zdjęcie: Wikimedia Commons, „Popeyes Warszawa Wars Sawa Junior Listopad 2026.jpg"
- Położenie lokali: OpenStreetMap, `data/raw/shops.json`
