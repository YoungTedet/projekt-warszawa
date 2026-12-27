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

## Okna, ściany i witryny z bliska

Kod: `src/world/okna.js` (rama, zasłony, rzeczy na parapecie), `slady.js` (ślady na ścianach), `przyziemie.js` (rury, kinkiety, skrzynki, kratki, parapety), `shopfront.js` (witryny). Wszystkie szczegóły są wymyślone i losowane z ziarna budynku; nie opisują konkretnych domów.

| Co | Skąd wzór |
|---|---|
| Firanki, zazdrostki, rolety, żaluzje, plisy, doniczki | wiedza ogólna o warszawskich mieszkaniach, bez zdjęć |
| Obrys zburzonego sąsiada, gniazda po belkach, farba pokoi, przewody kominowe | typowe ślepe ściany śródmieścia, bez wskazania adresu |
| Zamalowane bazgroły, kable, puszki, ślad po szyldzie, kotwy | wiedza ogólna, bez zdjęć |
| Godziny otwarcia, „pchać” i „ciągnąć”, zakazy, karty | tekst i figury rysowane w kodzie; karty to prostokąty bez znaków firm |

Sprawdzone gotowe rozwiązania:

| Rozwiązanie | Licencja | Decyzja |
|---|---|---|
| Własna niescalona gałąź z oknami (commit `5f7a1be`) | nasze | wzięte: głębia ościeży, rury i kinkiety z siatek |
| Faktury tynku z `docs/tekstury.md` (odpryski, tynk do cegły, zacieki) | jak w tamtym pliku | już były w grze, ślady nakładają się na nie |
| `three-interior-mapping`, `three-fenestra` | MIT | nie: pokój za szybą liczy już `glass.js`, a te paczki wymagają osobnych siatek okien |
| Poly Haven „Modular Urban Apartments Facade”, ambientCG Facade i Door | CC0 | nie: gotowe fasady mają własny podział okien i nie pasują do brył z OSM |
