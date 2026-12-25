# Referencje: zwykła zabudowa śródmieścia

Zdjęcia z Wikimedia Commons, tylko do oglądania; w projekcie nie ma żadnego z nich.

| Plik na Commons | Co z niego wzięte |
|---|---|
| `Plac Konstytucji Warsaw 2022 aerial.jpg` | MDM: jasny piaskowiec, dachy szare i ceglastobrązowe, zielone krawędzie z blachy |
| `2019 Warszawa widok z PKiN na południe, 1.jpg` | Al. Jerozolimskie od góry: tynki białe, jasnoszare, żółte i różowe, ciemne mansardy, pojedynczy dach z dachówki, patyna |
| `Aleje Jerozolimskie, kamienice.jpg` (Kosa1086, 2015, CC BY-SA 4.0) | Hotel Polonia Palace (ciepły beż, balkony, mansarda z lukarnami), kamienice Rakmana, Dawidsohna i Kadyńskiego |
| `Ulica Zgoda w Warszawie 2019.jpg` | żelazne balkony, blok z lat 60. z białymi płytami balkonów |
| `2026 Warszawa Dom i Kamienica Jabłkowskich, podwórko z muralem, 3.jpg` | podwórko: tynk ochrowy i biały, proste okna, cienkie ciemne parapety |

Przybliżone albo wymyślone: rozmieszczenie bram, balkonów, mansard i urządzeń na dachach, barwy budynków bez koloru w OSM, wnętrza sklepów i biur, wzór tabliczki z numerem (z pamięci).
Poprawki do danych OSM na podstawie zdjęć są w tabeli `KNOWN` w `src/data/facades.js`.

## Ściany z bliska: okna, wejścia, rury (25.12.2026)

Kod: `src/world/okna.js` (shader: ościeże, rama, zasłona, krata, ślady wieku), `src/world/przyziemie.js` (siatka: rury, stopnie, kinkiety, skrzynki gazowe, kratki, parapety podwórek). Szczegóły są wymyślone i nie mają oparcia w zdjęciach konkretnych domów; okna i drzwi z `KNOWN` zostają w swoich miejscach.

Nie pobrano żadnego pliku i nie skopiowano cudzego kodu. Sprawdzone gotowe rozwiązania:

| Co | Licencja | Dlaczego nie |
|---|---|---|
| [three-fenestra](https://github.com/codedgar/three-fenestra) 0.3.0 | MIT | pokoje za szybą dla MeshStandardMaterial; pokoje mamy już w `glass.js`, a chodziło o ościeże i ramy w materiale Lambert |
| [three-interior-mapping](https://github.com/mohsenheydari/three-interior-mapping) | MIT | to samo: wnętrze pokoju, bez stolarki |
| [Modular Urban Apartments Facade](https://polyhaven.com/a/modular_urban_apartments_facade), Poly Haven | CC0 | 118 tys. trójkątów, a okna nie trafiłyby w podział ścian z `facade.js` |
| Rollershutter Window 01–03, Poly Haven | CC0 | przemysłowe rolety; prosta roleta w shaderze nic nie waży |
| Facade 001–025, Door 001–002, [ambientCG](https://docs.ambientcg.com/license/) | CC0 | gotowe układy okien i drzwi, których nie da się dopasować do przęseł i epoki domu |
