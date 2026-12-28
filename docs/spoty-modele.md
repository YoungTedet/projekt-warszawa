# Modele na spoty i w okolice Zamku

Trzy niezależne zestawy uproszczonych modeli ze Sketchfaba, wszystkie na licencji CC BY 4.0 (odczytana z opisu wpisanego w każdy plik GLB). Surowe pliki leżą poza repozytorium.
W grze jeszcze nie stoją: to same dane, bez miejsc, kolizji i fizyki.

| Zestaw | Siatki | Tekstura |
|---|---|---|
| 25 modeli na spoty | `public/modele/spoty.dat` (2,1 MB) | `public/modele/spoty.ktx2` (1,5 MB, 2048 × 4096) |
| modele do nowych spotów (grudzień 2026) | `public/modele/spoty40.dat` | `public/modele/spoty40.ktx2` (2048 × 4096) |
| 7 modeli w okolice Zamku | `public/modele/zamek.dat` (1,1 MB) | `public/modele/zamek.ktx2` (0,5 MB, 2048 × 1536) |

## Format

Plik `.dat` jest spakowany gzipem: 4 bajty długości nagłówka (little endian), nagłówek JSON, dalej bufory. Nagłówek to `klucz → { q, min, max, lod: [bliski, średni, daleki] }`, a poziom to `{ v, i, p, n, u, x }`: liczba wierzchołków i indeksów oraz przesunięcia buforów liczone od końca nagłówka.
`p` Int16 × `q` = metry, `n` Int8 / 127, `u` Uint16 / 65535, `x` Uint16 (indeksy).
Osie: x wzdłuż długości, y w górę, z w bok; środek w (0, 0), spód na y = 0. Jeden zestaw = jeden atlas = jeden materiał, więc pule instancji mogą go dzielić. Materiał musi być dwustronny (`DoubleSide`), a tekstura jest w sRGB i ma wpalone lekkie cieniowanie zagłębień.

## Krawędzie do ślizgu (metry, układ modelu)

Zmierzone na najbliższym poziomie, z dokładnością ok. 1–2 cm.

| Klucz | Krawędzie i powierzchnie |
|---|---|
| `rurka` | rura na y 0,69, wzdłuż x od −2,49 do 2,49, przy z = 0, szerokość 0,14 |
| `bariera` | górna krawędź na y 1,05, wzdłuż x od −2,17 do 2,17, przy z od 0,12 do 0,18; jazda od strony +z, słupki od −z |
| `rury` | górne rury ok. y 1,2–1,48, wzdłuż x; stalowe słupki stojaka wystają do 1,97, więc ślizg po całej długości jest zablokowany |
| `kratownica` | dwie górne rury na y 0,29, wzdłuż x (1,25 m), przy z ±0,12; odcinki można łączyć w szereg |
| `kontener` | długie ściany i tył na y 0,88, wzdłuż x przy z ok. ±1,19; wysoki przód od strony +x na 1,59; dno na 0,02 |
| `przyczepa` | platforma na y 0,53, x od −2,8 do ok. 1,4, z do ok. ±0,8; nadkola do 0,83 przy x od −2,17 do −0,65; dyszel od strony +x |
| `paleta` | paleta na 0,10, warstwy bloczków ok. 0,29, 0,48 i 0,68 |
| `plyty` | kostka na y 0,49, przy x od 0,35 wyższy rząd na 0,58; paleta na 0,13 |
| `skrzynia` | wieko na 1,04, niższy próg na 0,44 |
| `wozek` | platforma na y 0,27, x ±0,6, z ±0,29; uchwyt od strony −x do 0,92 |
| `paleciak` | widły na y 0,08, x od −0,75 do ok. 0,4, przy z ok. ±0,21; dyszel od strony +x |
| `rampa` | pochylnia rośnie w stronę +x: 0,04 na początku, 0,17 w środku, 0,39 przy x 0,74, 0,57 przy x 1,10, krawędź na 0,64 |
| `najazd` | próg 0,055, przejazd wzdłuż z |
| `tory` | główki szyn na y 0,27, wzdłuż x (7,24 m), przy z ±0,75 |
| `materac` | góra na y 0,37, przy brzegach 0,29 |
| `beben` | stojący: tarcza na y 0,89, średnica 0,89 |
| `stojak` | łuki do y 0,75 i 0,05 u dołu, przy z = 0; nie jest ciągłą krawędzią |
| `rusztowanie` | podesty ok. y 2,0, 4,0 i 5,94 |
| `namiot` | dolny brzeg dachu ok. y 1,9–2,0, boczne płachty do ok. 0,8 |
| `ciezarowka` | dach zabudowy na 3,24, przód od strony +x |

`koparka`, `glosniki`, `lezak`, `liny` i `slup` nie mają krawędzi do jazdy, tylko bryłę do kolizji.

## Modele na spoty

| Klucz | Model | Autor | Trójkąty: oryginał → trzy poziomy | Wymiary x × z × y (m) | Zmiany |
|---|---|---|---|---|---|
| `koparka` (koparka) | [Hitachi excavator](https://sketchfab.com/3d-models/hitachi-excavator-3dde2c846cc54a4d9fabcc821c9b9caa) | Lassi Kaukonen | 299999 → 10000, 3600, 2000 | 10,23 × 4,36 × 5,88 | napisy producenta zamalowane |
| `ciezarowka` (ciężarówka z zabudową) | [Box-truck](https://sketchfab.com/3d-models/box-truck-b0e8788b6b774fe3a18eda1895a2b8fe) | Cristian Rus | 31357 → 10499, 3599, 1299 | 7,20 × 2,92 × 3,24 | znak na zabudowie zamalowany |
| `kontener` (kontener na gruz) | [German Skip-Waste Container  (Low-Poly Asset)](https://sketchfab.com/3d-models/german-skip-waste-container-low-poly-asset-8eb3cde3502d423b83cbb48b7e48ef6e) | TRYFIELD | 506 → 504, 299, 90 | 6,50 × 2,42 × 1,59 | bez jednej zdublowanej warstwy farby |
| `paleta` (paleta bloczków betonowych) | [Construction Pallet - Photoscan (Optimized)](https://sketchfab.com/3d-models/construction-pallet-photoscan-optimized-ee1dc525a33d499bbad75c4e110050cd) | GameDev Nick | 91444 → 4000, 1400, 800 | 1,20 × 1,09 × 0,69 |  |
| `namiot` (namiot targowy) | [Display Tent](https://sketchfab.com/3d-models/display-tent-3a4443d29ae34efcbf6a4e97993a216e) | Dimension Dazzle | 79264 → 6500, 2199, 500 | 6,01 × 3,06 × 2,99 |  |
| `rury` (stos rur w stojaku) | [Concrete Pipes_12_MB](https://sketchfab.com/3d-models/concrete-pipes-12-mb-7b156401a8aa4f01880618c938a219f9) | Mehdi Shahsavan | 13154 → 4000, 1600, 900 | 5,00 × 2,06 × 1,97 |  |
| `skrzynia` (skrzynia na sprzęt) | [Transport case](https://sketchfab.com/3d-models/transport-case-812e6f81a90e4e1a9d28ae3831f2b44b) | Sousinho | 13283 → 3599, 1300, 260 | 1,20 × 0,78 × 1,06 |  |
| `glosniki` (głośniki sceniczne) | [Line array speaker - Free 3D Model](https://sketchfab.com/3d-models/line-array-speaker-free-3d-model-c7d35583196a46279c7eae6cd43ce854) | Horrd | 30056 → 4000, 1300, 600 | 0,91 × 0,70 × 1,84 |  |
| `kratownica` (odcinek kratownicy) | [Square Truss Straight Segment 21](https://sketchfab.com/3d-models/square-truss-straight-segment-21-f43719b6267645a587a9d3959b5f2d2b) | akerStudio | 13744 → 2600, 1000, 926 | 1,25 × 0,29 × 0,29 |  |
| `najazd` (najazd na kable) | [Cable Cover Protector Yellow 3D Scan](https://sketchfab.com/3d-models/cable-cover-protector-yellow-3d-scan-12bef97383274bd9aa31e233baefd58f) | grafi | 99986 → 1200, 400, 100 | 0,51 × 0,43 × 0,05 |  |
| `rampa` (najazd z desek) | [Game Ready Wooden Stunt Ramp / Low Poly](https://sketchfab.com/3d-models/game-ready-wooden-stunt-ramp-low-poly-29088719bd8049ceba68ebae15238736) | PropShop™ | 1054 → 1054, 500, 400 | 3,00 × 1,45 × 0,64 | napisy na beczkach zamalowane, beczki własne |
| `rurka` (rurka skaterska) | [DIY Skate Rail / Low Poly](https://sketchfab.com/3d-models/diy-skate-rail-low-poly-3a203460f48047a7be373a09cf24beb2) | Pedro@What-a-mess | 150 → 150, 150, 80 | 4,98 × 0,89 × 0,69 | nazwa sklepu zamalowana |
| `wozek` (wózek bagażowy) | [BaggageCart](https://sketchfab.com/3d-models/baggagecart-0d624fe6d01045a2a66a038cea6cfb00) | kurasdenis95 | 5774 → 2999, 1100, 500 | 1,20 × 0,58 × 0,92 |  |
| `paleciak` (paleciak) | [Low Poly Pallet Jack](https://sketchfab.com/3d-models/low-poly-pallet-jack-5b0b9b7b1e1640cf9804588a763cc9f1) | Monke | 1854 → 1854, 900, 450 | 1,54 × 0,55 × 1,21 |  |
| `lezak` (leżak) | [deck chair](https://sketchfab.com/3d-models/deck-chair-38de6171cbeb41c5bdc49c07df76ede9) | MaX3Dd | 1576 → 1576, 800, 599 | 1,06 × 0,67 × 0,94 |  |
| `przyczepa` (przyczepa z platformą) | [Trailer](https://sketchfab.com/3d-models/trailer-b2dd63b6c34d4a3a934abcafa6924b98) | jimbogies | 123944 → 9000, 3399, 1399 | 5,73 × 2,53 × 0,83 |  |
| `plyty` (paleta kostki brukowej) | [Pile of paving stones on a wooden pallet](https://sketchfab.com/3d-models/pile-of-paving-stones-on-a-wooden-pallet-0bfb0a34680f489ebcf1f605ed49cf69) | Оrрндп ЯТG | 48996 → 4000, 1499, 700 | 1,35 × 1,12 × 0,58 | bez czarnego spodu skanu |
| `tory` (tor z podkładami) | [Gleisabschnitt / WWII Railway](https://sketchfab.com/3d-models/gleisabschnitt-wwii-railway-b8a23bf1330e4741be2e3732b9bd9372) | Alexandr Kovbasa | 3402 → 3400, 1499, 700 | 7,24 × 2,46 × 0,27 |  |
| `stojak` (stojak rowerowy) | [Bike Rack](https://sketchfab.com/3d-models/bike-rack-bb71ca627c5c44aba68c610fbfa24cd2) | Sam54123 | 8384 → 2000, 800, 560 | 2,12 × 0,07 × 0,76 |  |
| `rusztowanie` (rusztowanie) | [Realistic Metal Scaffolding](https://sketchfab.com/3d-models/realistic-metal-scaffolding-c1f03864ec72449c8968f0630c287c8d) | Jungle Jim | 28028 → 9000, 4000, 1800 | 7,89 × 0,85 × 6,49 |  |
| `slup` (słup ogłoszeniowy) | [Advertising column](https://sketchfab.com/3d-models/advertising-column-6bf641d1fd86426abd1edf1bc69a8f86) | GGBot | 212 → 212, 212, 100 | 1,57 × 1,54 × 3,65 | prawdziwe plakaty zastąpione naszymi, zmyślonymi |
| `materac` (materac) | [Mattress](https://sketchfab.com/3d-models/mattress-6a526b42e6a34a4ba12136a40d9a686b) | Miguel Ángel Jiménez | 34368 → 2500, 900, 250 | 1,84 × 1,24 × 0,38 |  |
| `liny` (słupki z liną) | [Red Velvet Rope Barriers](https://sketchfab.com/3d-models/red-velvet-rope-barriers-809c332e18f54d4784a94456fa1cecc8) | danlovesmothers | 10000 → 3500, 1400, 500 | 3,07 × 0,34 × 0,99 |  |
| `bariera` (stalowa bariera drogowa) | [GuardRail and Terminal](https://sketchfab.com/3d-models/guardrail-and-terminal-693dee3dc6a1495f90ab0ba1f8237cb4) | xplanepilot | 2936 → 2936, 1300, 849 | 4,34 × 0,40 × 1,09 |  |
| `beben` (bęben po kablu) | [Cable Spool](https://sketchfab.com/3d-models/cable-spool-22ddb8e02f944fb7b5662f14fdc50e5e) | wolfgar74 | 1664 → 1664, 800, 300 | 0,89 × 0,89 × 0,89 |  |

## Modele do nowych spotów (`spoty40`)

Klucze są w `NOWE_MODELE` (`src/world/spoty-modele.js`); klucz może należeć tylko do jednego zestawu, więc wózek sklepowy to `wozek_sklepowy`, a `wozek` zostaje wózkiem bagażowym. W spocie używa się ich tak samo: `model('beczka', u, v, obrót, { k: skala })`.
Osie jak wyżej: x wzdłuż, y w górę, z w bok; w spocie z modelu odpowiada kierunkowi v.

| Klucz | Ustawienie i krawędzie (metry, układ modelu) | Bryły do `BRYLY` w `spoty.js` |
|---|---|---|
| `beczka` | stojący keg, średnica 0,40; górna obręcz na y 0,37, wieko w środku na 0,28–0,31. Przewrócony (`lezy`) ma y 0,40 | `[[-0.18, 0.18, -0.18, 0.18, 0.36]]` |
| `wozek_sklepowy` | przód od strony +x, uchwyt od −x; obręcz kosza na y 0,77 przy x −0,15 i 0,74 przy x 0,45, wzdłuż x przy z ±0,23 (tył) do ±0,19 (przód); uchwyt na 0,88 przy x −0,35; dno kosza ok. 0,42 | `[[-0.45, 0.45, -0.27, 0.27, 0.75]]` |
| `budka` | otwarty przód od strony +z; dach na y 2,00; betonowa stopa na 0,12 (x ±0,20, z od −0,29 do 0,12); dół obudowy na 0,66 | `[[-0.33, 0.33, -0.29, 0.29, 2]]` |
| `kon` | grzbiet na y 1,06, wzdłuż x od −0,82 do 0,82 (z zaokrąglonymi końcami ±0,90), przy z = 0, szerokość 0,35; dwa uchwyty przy x ±0,22 wystają do 1,16, więc wolny odcinek to −0,20…0,20 albo oba końce; spód na 0,76, nogi do x ±0,95 i z ±0,45. Przy `k: 0.6` grzbiet jest na 0,64 | `[[-0.9, 0.9, -0.18, 0.18, 1.06]]` |
| `opony` | cztery opony, średnica 0,62; góra na y 0,72, felga w środku ok. 0,69; jedna opona ma 0,18 wysokości | `[[-0.28, 0.28, -0.28, 0.28, 0.72]]` |
| `tlumik` | leży; puszka: grzbiet na y 0,37, wzdłuż x od −0,60 do 0,23, średnica 0,37; końcówka: grzbiet na 0,27, x od 0,23 do 0,60, średnica 0,17, oś na 0,18 | `[[-0.6, 0.23, -0.18, 0.18, 0.37], [0.23, 0.6, -0.09, 0.09, 0.27]]` |
| `sztanga` | gryf na y 0,24, wzdłuż x od −0,66 do 0,66, średnica 0,03; talerze o średnicy 0,45 przy x ±0,68…0,80, czopy do ±1,10 na y 0,25 | `[[-0.8, -0.66, -0.2, 0.2, 0.45], [0.66, 0.8, -0.2, 0.2, 0.45]]` |
| `konik` | głowa od strony +x; siodło i zad na y 0,91–0,97, x od −0,70 do 0,10, szerokość 0,20; głowa do 1,34; mosiężna żerdź przy x 0,14, z 0, od 0 do 1,69, średnica 0,05; kopyta sięgają y 0 (zwykle wisi na żerdzi, więc podnieś o 0,2–0,4) | `[[-0.6, 0.45, -0.12, 0.12, 0.95], [0.4, 0.75, -0.07, 0.07, 1.34]]` |
| `antena` | czasza o średnicy 1,51 patrzy w +z i w górę (oś odchylona od pionu o 52°); środek brzegu (0; 0,71; −0,02), najniższy punkt brzegu na y 0,11 przy z 0,45, najwyższy na 1,31 przy z −0,49, głębokość 0,2; ramię ze stopą do ściany kończy się przy z −0,80, y 0,57–0,69, x 0,36 | `[[-0.7, 0.7, -0.3, 0.3, 0.75]]` albo rampa z równania brzegu: y = 0,71 − 1,26 · (z + 0,02) |
| `fortepian` | klawiatura od strony +x, ogon od −x; zamknięte wieko płaskie na y 1,07: od x −1,02 do 0,86 przy z od 0,10 do 0,45, prosta krawędź wzdłuż x od −0,81 do 0,86 przy z 0,75; od strony −z wcięcie: wieko zaczyna się przy x −0,96 (z 0), −0,77 (z −0,2), −0,38 (z −0,3), 0,05 (z −0,5), 0,20 (z −0,7); listwa przed klawiszami na 0,83, x 0,80…1,03 | `[[-0.95, 0.86, -0.1, 0.74, 1.07], [-0.1, 0.86, -0.4, -0.1, 1.07], [0.2, 0.86, -0.74, -0.4, 1.07], [0.86, 1.03, -0.75, 0.75, 0.83]]` |
| `klawiatura` | część fortepianu, osobny klucz w tym samym układzie: prostokąt x od 0,843 do 0,997, z od −0,651 do 0,650, wierzch na y 0,848 | w bryle fortepianu |
| `maluch` | przód od strony +x; dach na y 1,40 w osi i 1,36 przy z ±0,45, x od −0,85 do 0,35; maska na 0,87–0,90 (x 0,80…1,40); tylna klapa opada z 1,11 (x −1,11) do 0,80 (x −1,39); zderzaki przy x ±1,53 | `[[-1.45, 1.5, -0.74, 0.74, 0.87], [-1, 0.5, -0.6, 0.6, 1.38]]` |
| `rozek` | stoi na czubku: wafel od y 0 (średnica 0,1) do ok. 1,0 (0,48), lody do 2,00, największa średnica 0,69 na ok. 1,30. Przewrócony (`lezy`) ma długość 2,00 i wysokość ok. 0,69 | `[[-0.3, 0.3, -0.3, 0.3, 1.95]]` |
| `ul` | wylot od strony +x; kalenica na y 1,25, wzdłuż x od −0,59 do 0,59, przy z 0; połacie opadają do 1,14 przy z ±0,33, okap ±0,39; skrzynia x ±0,50, z ±0,31, nogi do y 0,20 | `[[-0.58, 0.58, -0.36, 0.36, 1.2]]` |
| `zawor` | wielkość rzeczywista, w spocie powiększaj `k`; pion przy x 0,07, pokrętło na y 0,24 (średnica 0,09), pozioma odnoga w stronę −x na osi 0,06, króciec w stronę +x na 0,16 | mnożone przez `k`: `[[0.03, 0.11, -0.04, 0.02, 0.24], [-0.136, 0.03, -0.04, 0.02, 0.12]]` |
| `dzwon` | sam dzwon z łańcuchami i sznurem serca, bez belki; brzeg na y 0,26, średnica 0,53, ramię na 0,68 (średnica 0,28), koniec sznura na 0. **Oś zawieszenia:** prosta równoległa do x przez y 0,885, z 0,015; wokół niej kołysz model, belka stoi | bez wpisu (wisi i się kołysze); gdy stoi na ziemi: `[[-0.22, 0.22, -0.22, 0.22, 0.68]]` |
| `dzwon_belka` | belka dzwonu, ten sam układ co `dzwon`; x ±0,62, z od −0,055 do 0,085, y od 0,885 do 1,045; wierzch do ślizgu na 1,045 wzdłuż x | słupy i zawieszenie robi spot |
| `wanna` | kran od strony +x; rant na y 0,63, dookoła: proste wzdłuż x przy z ±0,40, x ±0,50, końce zaokrąglone do ±0,80; dno w środku na 0,25 (x ±0,45, z ±0,15); kran do 0,76 przy x od 0,50 do 0,75, z ±0,15 | `[[-0.75, 0.75, -0.41, 0.41, 0.63]]` |
| `skarbiec` | ściana w tyle: x ±2,39, z od −2,07 do −1,24, wysokość 3,13 (wierzch do ślizgu wzdłuż x); okrągły otwór o średnicy 2,16, środek x −0,34, y 1,43, próg na y 0,34; drzwi otwarte w +z stoją prostopadle do ściany: x od −0,07 do 1,51, z od −0,50 do 2,11, do y 2,81; wolne przejście przed otworem to x od −1,42 do −0,07 | `[[-2.39, -1.42, -2.07, -1.24, 3.13], [0.74, 2.39, -2.07, -1.24, 3.13], [-1.42, 0.74, -2.07, -1.24, 0.34], [-0.07, 1.51, -0.5, 2.11, 2.81]]` (bryły stoją na ziemi, więc nadproże nad otworem nie ma kolizji) |

| Klucz | Model | Autor | Trójkąty: oryginał → trzy poziomy | Wymiary x × z × y (m) | Zmiany |
|---|---|---|---|---|---|
| `beczka` (keg 30 l) | [Low Poly 30L Steel Barrel](https://sketchfab.com/3d-models/low-poly-30l-steel-barrel-051d93b09c7e4de48e6c57f607a9bbde) | dcsdigital.design | 21636 → 2999, 1200, 559 | 0,40 × 0,40 × 0,37 | oryginał bez tekstur: stal, brud i pas z nazwą własne |
| `wozek_sklepowy` (wózek sklepowy) | [Shopping Cart](https://sketchfab.com/3d-models/shopping-cart-b96f896453b240ae804d0399f1faf027) | AdrianXY | 2220 → 2220, 760, 460 | 0,91 × 0,56 × 0,88 | oryginał bez tekstur: metal i napis na uchwycie własne; z daleka druty są wstążkami |
| `budka` (budka telefoniczna) | [Public Phone Booth](https://sketchfab.com/3d-models/public-phone-booth-d86b8632da384514965b9d920815334e) | tribhuvantechnoart | 4753 → 3599, 1199, 339 | 0,66 × 0,58 × 2,00 | nazwa sieci, okładka gazety i naklejki zastąpione naszymi |
| `kon` (koń gimnastyczny) | [Antique Gymnastics Pommel Horse](https://sketchfab.com/3d-models/antique-gymnastics-pommel-horse-c344357892b748f8aff899203273265c) | Last_Samurai | 153488 → 4200, 1300, 460 | 1,90 × 0,90 × 1,16 |  |
| `opony` (stos czterech opon) | [Old, dirty, stacked tires, PBR textures [free]](https://sketchfab.com/3d-models/old-dirty-stacked-tires-pbr-textures-free-f9d64bd1fdde49fe8571f83f59114663) | ZiemniaQ | 2478 → 2478, 800, 300 | 0,62 × 0,62 × 0,72 |  |
| `tlumik` (tłumik ciężarówki) | [Exhuast muffler](https://sketchfab.com/3d-models/exhuast-muffler-3163e0c9ef224901a33568113f62582d) | Silver10211 | 16896 → 1600, 500, 140 | 1,20 × 0,37 × 0,37 | rdza, przegrzana końcówka i naklejka własne |
| `sztanga` (sztanga z talerzami) | [Olympic barbell & plates](https://sketchfab.com/3d-models/olympic-barbell-plates-273b34b0213344b3a6faf52688ab4970) | Zbrojmistrz | 13488 → 3800, 1400, 620 | 2,20 × 0,45 × 0,45 | nazwa producenta zmieniona, bez talerzy leżących obok |
| `konik` (konik z karuzeli) | [Carousel Horse](https://sketchfab.com/3d-models/carousel-horse-7872323d00cf4654845c8f39d907e57d) | Ramón Ruiz | 2324 → 2324, 750, 260 | 1,60 × 0,27 × 1,69 | żerdź przemalowana na skręcany mosiądz, przetarcia |
| `antena` (zardzewiała czasza) | [Rusty House Satellite Dish](https://sketchfab.com/3d-models/rusty-house-satellite-dish-929f056abe02416da19d7b1aa805d235) | TomasKiniulis | 3174 → 2600, 800, 260 | 1,65 × 1,60 × 1,44 | obrócona przodem w +z |
| `fortepian` (fortepian; z kluczem `klawiatura`) | [Old Wooden Grand Piano](https://sketchfab.com/3d-models/old-wooden-grand-piano-c7c82e2445544191b541f2240ae8c4e7) | Mikael H. | 9001 → 3792, 1499, 419 | 2,06 × 1,51 × 1,07 | klawisze zamienione na prostokąt z teksturą, nazwa producenta zmieniona |
| `maluch` (mały fiat z PRL) | [Fiat 126p Maluch - free](https://sketchfab.com/3d-models/fiat-126p-maluch-free-907fe3ed09694c71b6b0e8b001d25d8d) | NETRUNNER_pl | 11944 (trzy auta) → 2547, 1499, 660 | 3,05 × 1,54 × 1,40 | jedno auto z trzech, bez wnętrza; znaczek, tablice i podwozie własne, lakier, szpary i kurz |
| `rozek` (reklamowy rożek) | [ICECREAM](https://sketchfab.com/3d-models/icecream-8d283399dde7478f8aa977b48a427c36) | gelmi.com.br | 61132 → 3000, 899, 419 | 0,69 × 0,70 × 2,00 | powiększony do 2 m |
| `ul` (ul skrzynkowy) | [Beehive box](https://sketchfab.com/3d-models/beehive-box-79e7f4b1d2db4e72bb51c804683da6bd) | blenderboom | 94576 → 3199, 999, 440 | 1,19 × 0,78 × 1,25 |  |
| `zawor` (zawór z pokrętłem) | [Pipe Wheel 3D scan](https://sketchfab.com/3d-models/pipe-wheel-3d-scan-5b8d5bb5ecdd4d8a80f71eabd4d08249) | grafi | 19971 → 3199, 1099, 519 | 0,27 × 0,11 × 0,25 |  |
| `dzwon` (dzwon; z kluczem `dzwon_belka`) | [Bell near Udzo Monastery](https://sketchfab.com/3d-models/bell-near-udzo-monastery-07e610e8be7444ba89fb7a6f6a404c86) | Nik | 34741 → 4199, 1497, 857 | 0,53 × 0,53 × 0,89 | belka ze skanu była pusta i postrzępiona, więc jest nowa, własna |
| `wanna` (wanna na lwich łapach) | [Low Poly Clawfoot Bathtub](https://sketchfab.com/3d-models/low-poly-clawfoot-bathtub-4335db80196f43fb9e4c6ec272dba80e) | Vault Models | 4956 → 4000, 1200, 340 | 1,60 × 0,89 × 0,76 |  |
| `skarbiec` (drzwi skarbca ze ścianą) | [Bank vault \| Armored Door \| Low poly](https://sketchfab.com/3d-models/bank-vault-armored-door-low-poly-627c684249a848f99f84b6941caddc49) | tasha.kosaykina | 48566 → 6000, 2200, 640 | 4,77 × 4,22 × 3,13 | bez przezroczystej szybki, ściana ustawiona równo z osią x |

Zmyślone nazwy na modelach: Browar pod Pałacem (keg), Bożenka (wózek, parodia z `docs/grafiki.md`), Teleplotka Polska (budka), Siłacz (sztanga), Furkot (tłumik), Kwiat 126p i tablica W0 KWIAT (maluch), Szopen i Syn (fortepian). Krój napisów: DejaVu.
`beczka` w dalekim poziomie ma drobne szpary w blasze, niewidoczne z 80 m.

## Modele w okolice Zamku

| Klucz | Model | Autor | Trójkąty: oryginał → trzy poziomy | Wymiary x × z × y (m) | Zmiany |
|---|---|---|---|---|---|
| `latarnia` (latarnia czarna) | [Classic Street Lamp Post](https://sketchfab.com/3d-models/classic-street-lamp-post-dea5920f66814e04a66fa87b338e0e8d) | sacapuntas | 11012 → 2500, 1000, 350 | 0,63 × 0,70 × 4,49 |  |
| `lampa` (latarnia miedziana) | [Ornate Bronze & Copper Lantern Light Pole](https://sketchfab.com/3d-models/ornate-bronze-copper-lantern-light-pole-2e70264dc2664e3b846303926db75089) | mana5677 | 16412 → 4500, 1700, 600 | 0,80 × 0,76 × 4,20 |  |
| `bruk` (kawałek bruku) | [cobblestone ground - lowpoly](https://sketchfab.com/3d-models/cobblestone-ground-lowpoly-a70ea3530a004baebe6c33c29cebe1de) | SPLEEN VISION | 256 → 256, 64, 8 | 7,94 × 4,00 × 0,00 |  |
| `portal` (portal kamienicy) | [Portal kamienicy Sienkiewicza 26 - Grudziądz](https://sketchfab.com/3d-models/portal-kamienicy-sienkiewicza-26-grudziadz-397e6d1e2571411da0d49231ae8708d7) | Aleksander Juszyński | 199999 → 7999, 2999, 1199 | 3,44 × 2,19 × 3,55 |  |
| `powoz` (powóz bez konia) | [Horse Drawn Carriage 3](https://sketchfab.com/3d-models/horse-drawn-carriage-3-4b0d0dda020041d8a9011b3b6a9c4bde) | gogiart | 14311 → 9000, 3600, 2399 | 6,17 × 1,88 × 2,04 |  |
| `lodka` (łódka z wiosłami) | [Wooden Boat](https://sketchfab.com/3d-models/wooden-boat-627ba38e06aa4536b90706a8626c74d4) | donnichols | 8770 → 4500, 1800, 1100 | 4,87 × 4,71 × 0,94 |  |
| `barka` (barka rzeczna) | [River Barge Amar](https://sketchfab.com/3d-models/river-barge-amar-8d56ba310e654b8da3413c27ff0e4ed1) | martyn169 | 107169 → 13999, 8940, 6014 | 61,56 × 7,00 × 10,86 |  |

`bruk` to płaski kawałek z teksturą, `portal` to skan samej ściany, otwarty z tyłu. `lodka` ma rozłożone wiosła, stąd szerokość. `barka` w dalekim poziomie nadal ma 6 tys. trójkątów, bo przy mniejszej liczbie kadłub się rozpadał.
`stojak` w dalekim poziomie ma cienki pasek przy ziemi między nogami: podmieniaj go dopiero z daleka (od ok. 40 m).
Wszystkie modele zostały uproszczone, a ich tekstury przeniesione do wspólnego atlasu.

## Odtworzenie

1. `blender -b --factory-startup -P scripts/modele/spoty.py -- <folder z GLB> <folder roboczy> <klucze…>`
2. `python3 scripts/modele/spoty-atlas.py <folder roboczy> <spoty|zamek> public`
3. `node scripts/modele/spoty-ktx2.mjs <atlas.rgba> <szerokość> <wysokość> <spoty|zamek|spoty40> <ktx2-encoder>`

Zestaw `spoty40` zamiast kroku 1 ma dwa: `python3 -I scripts/modele/spoty40-napisy.py <folder z GLB> <folder roboczy> public` (tekstury bez marek) i `blender -b --factory-startup -P scripts/modele/spoty40.py -- <folder z GLB> <folder roboczy> <klucze…>`. Farby i brud: `scripts/modele/spoty40_farby.py`. Dalej kroki 2 i 3 z nazwą `spoty40`; model bez pliku `.npz` w folderze roboczym nie wchodzi do paczki. Wymiary i wysokości: `node scripts/modele/spoty-pomiar.mjs spoty40`.
W atlasie są trzy wolne pola 512 × 512 na fotel, zjeżdżalnię i kajak (spis w `spoty-atlas.py`).
