# Złote Tarasy: zagłębiony plac i wieczorne światła (28 grudnia 2026)

Kod: `src/landmarks/tarasy-plac.js` (miejsca, kolizje, ścieżki), `src/landmarks/decor/tarasy-plac.js` (rysowanie), szyldy w `decor/tarasy-szyldy.js`.

| Element | Skąd | Pewność |
|---|---|---|
| Krawędź placu, murek trawnika, łuk basenu, wieżyczka windy | OpenStreetMap (płoty, `water`, w334255808) | pewne |
| Balustrada ze stalową poręczą, linkami i kurtyną ciepłych lampek | kadr nocny przysłany przez Tadeusza (film 28:42) i spis w `docs/referencje-filmy-2.md` | wygląd pewny, wymiary na oko |
| Czerwone światło między lamelami windy, fioletowo-różowy neon kina, zielone okno, jasna witryna pod nim | ten sam kadr | wygląd pewny |
| Rotunda świecąca na pomarańczowo, żółtozielone szkło dachu, niebieskie światło przy wejściach | ten sam kadr | pewne nocą |
| Neon gitary na słupie przy Emilii Plater | film, spis | położenie przybliżone |
| Głębokość 4,2 m, szerokie schody od Emilii Plater, siedziska, witryny dolnego poziomu, nazwy na murze | ocenione z filmu lub wymyślone | domysł |

Nazwy to parodie: „mini kino”, „wju”, „MEWA fitness”, „SAŁATA”, „Soft Rock Cafe”. Ekrany i witryny są narysowane w kodzie; niczego nie skopiowano z filmu.

Plac jest zwykłym kawałkiem w `underground/levels.js` ze znacznikiem `plac`: rysuje go miasto, więc w pobliżu nie włączają się podziemia. Ma własny prostokąt maski ziemi (`taras` w `underground/maska.js`), bo leży poza kołem maski głównej.
Światła w `poswiata` i `neony` omijają krzywą tonalną, ponieważ wybielała nasycone barwy.
