# Tekstury materiałów

Pliki w `public/tex/` pochodzą z Poly Haven na licencji CC0 (<https://polyhaven.com/license>): wolno ich używać, zmieniać i rozpowszechniać bez podawania autora. Autorów wymieniamy z grzeczności. Pobrano 24.12.2026, rozdzielczość 1K (trzy ostatnie 2K, zmniejszone). Niczego nie wygenerowano w Kie.ai i niczego nie wzięto z Google Maps ani Street View.

| Plik | Materiał w mieście | Źródło | Autorzy | Bok kafla |
|---|---|---|---|---|
| `asfalt.webp` | jezdnie, parkingi, alejki asfaltowe | <https://polyhaven.com/a/asphalt_04> | Jenelle van Heerden, Sergej Majboroda | 4,04 m |
| `granit.webp` | duże płyty, kostka, krawężniki, okładziny | <https://polyhaven.com/a/granular_concrete> | Dario Barresi, Michael Jenkins | 2,40 m |
| `beton.webp` | płyty chodnikowe, bloki, dachy betonowe | <https://polyhaven.com/a/gravel_concrete> | Dario Barresi, Charlotte Baglioni | 2,12 m |
| `tynk.webp` | tynki | <https://polyhaven.com/a/painted_plaster_wall> | Amal Kumar | 2,00 m |
| `kamien.webp` | bloki kamienne | <https://polyhaven.com/a/concrete_floor_02> | Rob Tuytel | 2,00 m |
| `cegla.webp` | cegła | <https://polyhaven.com/a/red_brick> | Rob Tuytel | 1,40 m |
| `trawa.webp` | trawniki, dachy zielone | <https://polyhaven.com/a/leafy_grass> | Charlotte Baglioni | 2,00 m |
| `ziemia.webp` | ziemia, przedepty | <https://polyhaven.com/a/dirt_floor> | eye-candy.xyz | 2,07 m |
| `kora.webp` | kora spękana | <https://polyhaven.com/a/bark_willow_02> | Charlotte Baglioni | 2,15 m |
| `papa.webp` | papa na dachach | <https://polyhaven.com/a/tarred_gravel> | Dimitrios Savva | 2,20 m |
| `spekany.webp` | stary, popękany asfalt (płatami na alejkach, parkingach i jezdniach) | <https://polyhaven.com/a/asphalt_02> | Rob Tuytel | 3,00 m |
| `plamy.webp` | duże plamy, ślady opon i pęknięcia na jezdniach i parkingach; w mniejszej skali zacieki na płytach i torowisku | <https://polyhaven.com/a/aerial_asphalt_01> | Rob Tuytel | 30,00 m |
| `beton-lany.webp` | beton z odciskiem szalunku (warstwa dla elewacji) | <https://polyhaven.com/a/concrete_wall_008> | Dario Barresi, Charlotte Baglioni | 2,71 m |
| `tynk-stary.webp` | stary tynk (warstwa dla elewacji) | <https://polyhaven.com/a/grey_plaster_03> | Rob Tuytel | 1,00 m |
| `cegla-czerwona.webp` | czerwona cegła domów ceglanych | <https://polyhaven.com/a/brick_wall_006> | Jan Burghardt | 3,00 m |
| `cegla-stara.webp` | stara, nierówna cegła | <https://polyhaven.com/a/brick_wall_09> | Rob Tuytel, Matterfield | 2,01 m |
| `klinkier-ciemny.webp` | ciemny klinkier | <https://polyhaven.com/a/brick_wall_10> | Dimitrios Savva | 1,90 m |
| `tynk-drobny.webp` | drobny tynk frontów | <https://ambientcg.com/a/Plaster002> | ambientCG | 1,50 m |
| `tynk-odpryski.webp` | farba i tynk odpadające płatami (podwórka, ściany ślepe) | <https://ambientcg.com/a/PaintedPlaster015> | ambientCG | 2,40 m |
| `tynk-zacieki.webp` | tynk z zaciekami (podwórka) | <https://polyhaven.com/a/white_plaster_02> | Rob Tuytel | 2,60 m |
| `tynk-do-cegly.webp` | tynk odpadający do cegły (podwórka) | <https://ambientcg.com/a/PaintedPlaster010> | ambientCG | 2,60 m |
| `beton-plyty.webp` | płyty betonowe bloków | <https://polyhaven.com/a/concrete_wall_004> | Dario Barresi, Charlotte Baglioni | 2,40 m |
| `beton-plukany.webp` | beton płukany bloków | <https://ambientcg.com/a/Concrete049> | ambientCG | 1,40 m |
| `plytki-biale.webp` | białe płytki na parterach bloków | <https://polyhaven.com/a/long_white_tiles> | Jenelle van Heerden, Sergej Majboroda | 1,27 m |
| `lastryko.webp` | posadzki stacji metra (płyty 60 cm) | <https://ambientcg.com/a/Tiles040> | ambientCG | 4,80 m |
| `beton-zacieki.webp` | beton ze śladami w stacjach metra | <https://ambientcg.com/a/Concrete034> | ambientCG | 1,10 m |
| `stal.webp` | szczotkowana stal w stacjach metra | <https://ambientcg.com/a/Metal009> | ambientCG | 1,00 m |
| `tluczen.webp` | podtorze w stacjach metra | <https://ambientcg.com/a/Gravel043> | ambientCG | 1,60 m |

## Format

Każdy plik to szary obraz 1024 × 4096, złożony z czterech kwadratów jeden pod drugim: jasność względem średniej (0,5 = bez zmiany), normalna x, normalna y, czwarty kanał (chropowatość; w cegle 1 = cegła, 0 = spoina; w trawie 1 = zielona, 0 = sucha). Jasność to luminancja liniowa podzielona przez średnią; w `spekany.webp` ma złagodzony kontrast (potęga 0,62) i przytłumione plamy większe niż ćwierć kafla. `plamy.webp` niesie tylko jasność: ziarno drobniejsze od ok. 15 cm jest usunięte, bo przy tej skali wyglądało jak żwir, a normalne są płaskie. Barwa z oryginałów nie jest używana, bo kolor daje miasto. Pliki rozpakowuje `src/world/textures-worker.js`, a w pamięci karty tworzą jedną tablicę 1024 × 1024 × 14, około 78 MB z mipmapami. Pobieranie: 14 MB, po starcie gry.

## Materiały ścian z odcieniem

Dziesięć warstw od `cegla-czerwona` do `plytki-biale` robi `scripts/tekstury/sciany.py` ze zdjęć CC0 w rozmiarze 1K: `python3 -I scripts/tekstury/sciany.py <folder ze zdjęciami>`. Czwarty kanał jest tu położeniem barwy między dwoma skrajnymi odcieniami materiału, a same odcienie (względem średniej) skrypt zapisuje w `src/world/sciany-barwy.js`. Dzięki temu cegła prześwituje spod tynku swoim kolorem, a tynk zachowuje kolor budynku. Nakłada je `texSkin()` w `facade.js`; który materiał dostanie ściana, zależy od epoki, strony domu i ziarna budynku.

## Materiały stacji metra

Cztery warstwy od `lastryko` do `tluczen` robi `scripts/tekstury/metro.py` ze zdjęć CC0 z ambientCG w rozmiarze 1K, pobranych 26.12.2026. Czwarty kanał to chropowatość.

## Drzwi z modeli

`drzwi.webp` robi `scripts/tekstury/drzwi.py`: fotografuje pobrane modele na wprost i układa je w jednej warstwie, więc drzwi w `facade.js` nie mają własnych trójkątów. Kolor farby losuje ziarno budynku. Modele są na licencji [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/):

| Część | Model | Autor | Zmiany |
|---|---|---|---|
| brama kamienicy | [Tenement doors in the night](https://sketchfab.com/3d-models/tenement-doors-in-the-night-967a3d04c49e46e68b9c7ae42aa23791) | Orzechu | sam front, bez muru i graffiti, inne kolory farby |
| drzwi podwórkowe | [Old_Door_Blue](https://sketchfab.com/3d-models/old-door-blue-5ab1321da2b74521bbf9c1baa47ad496) | goodronx | sam front, inne kolory farby |
| drzwi wejściowe domów MDM i bloków | [Vintage Double Wooden Doors - 4096px²](https://sketchfab.com/3d-models/vintage-double-wooden-doors-4096px2-f2dd02e03ded432eb0ef080de0751b4a) | Mark Peters | same skrzydła, z naświetlem i bez, inne kolory farby |

## Pamięć

Pamięć karty: 25 warstw po 1024 × 1024 to około 133 MB przy „Teksturach: pełne” (wysoka, ultra). Niżej wczytuje się połowa boku (512), czyli około 33 MB.

## Niebo dnia

`public/img/niebo-dzien.jpg`: „Kloofendal 48d Partly Cloudy (Pure Sky)”, Greg Zaal i Jarod Guest, Poly Haven, licencja CC0, <https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky>. Zmiany: z panoramy HDR 4096 × 2048 została górna połowa (4096 × 1024, JPG); słońce i poświata są wycięte i wypełnione barwą nieba wokół; jasności ściśnięte łagodną krzywą; zdjęcie jest odbarwione do połowy i rozjaśnione, a chmury nad horyzontem mają usunięty różowy odcień. Słońce na zdjęciu: 34,26° od środka, wysokość 47,9°.

## Liście ze zdjęć

`public/tex/liscie.webp` (1,1 MB, 3072 × 4096): zdjęcia liści z ambientCG, licencja CC0 (<https://docs.ambientcg.com/license/>), pobrane 24.12.2026 w wersji 1K-JPG: LeafSet004 (<https://ambientcg.com/a/LeafSet004>, liście sercowate, pole lipy), LeafSet010 (<https://ambientcg.com/a/LeafSet010>, klon) i LeafSet024 (<https://ambientcg.com/a/LeafSet024>, liście owalne, młode drzewa). Zmiany: liście wycięte, ułożone na narysowanych gałązkach, z cieniem rzucanym na liście pod spodem; średnia jasność i pokrycie pól dopasowane do atlasu rysowanego. Trzy pola 1024 × 1024 w poziomie, a w pionie cztery szare obrazy: jasność, odcień, pochylenie, przezroczystość. Rozpakowuje je `src/world/leaves-worker.js`; w pamięci karty ok. 17 MB. Na razie używają ich tylko bliskie drzewa przy Marszałkowskiej między Świętokrzyską a rondem Dmowskiego (`leafZone` w `src/world/leaves.js`). Kora na tym odcinku to istniejąca `kora.webp`, mocniej zaznaczona i użyta także na młodych pniach.

## Rośliny w rabatach

`public/img/rosliny.webp` (0,4 MB, 1536 × 640, 3 × 2 karty): kępy ułożone i sfotografowane z boku z modeli Poly Haven, licencja CC0 (<https://polyhaven.com/license>), pobrane 24.12.2026 w wersji 1K. Składa je `scripts/rosliny` (instrukcja w `serwer.mjs`).

| Karta | Model | Autorzy | Zmiany |
|---|---|---|---|
| gazania | <https://polyhaven.com/a/flower_gazania> | James Ray Cock, Jenelle van Heerden | chłodniejsze liście |
| złocień i aster | <https://polyhaven.com/a/flower_ursinia> | Jenelle van Heerden, Rico Cilliers | pomarańczowe płatki przebarwione na białe i fioletowe |
| barwinek | <https://polyhaven.com/a/periwinkle_plant> | Amal Kumar | żółte spody liści na zielone |
| żółte koszyczki | <https://polyhaven.com/a/flower_stinkkruid> | Jenelle van Heerden, Rico Cilliers | bez zmian |
| krzew | <https://polyhaven.com/a/shrub_04> | Rico Cilliers | jaśniejsza zieleń |

Gatunki dobrano z wyglądu; nie są to gatunki rosnące na placu Defilad.
