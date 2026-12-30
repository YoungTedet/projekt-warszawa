# Gotowe modele w grze

Meble uliczne z Poly Haven, licencja CC0 (podanie autora nie jest wymagane, podajemy je i tak).

| W grze | Model | Autor |
|---|---|---|
| stolik i krzesła w ogródkach | [outdoor_table_chair_set_01](https://polyhaven.com/a/outdoor_table_chair_set_01) | James Ray Cock |
| ławki z oparciem i bez | [modular_street_seating](https://polyhaven.com/a/modular_street_seating) | Stuart Attenborrow |
| tablica z menu przed lokalem (napisy własne, zmyślone) | [standing_chalkboard_01](https://polyhaven.com/a/standing_chalkboard_01) | ParzivalCG |
| donice (dwa rzędy skrzyń) | [planter_box_01](https://polyhaven.com/a/planter_box_01) | James Ray Cock |

## Jak to działa

- `scripts/modele/atlas.py` składa tekstury w `public/modele/ulica.webp`, a `scripts/modele/ulica.mjs` upraszcza geometrię i zapisuje `public/modele/ulica.dat`. Oba biorą folder z modelami w formacie glTF 1k (u Tadeusza `robocze/polyhaven`, poza gitem).
- Każdy model ma dwie wersje z bliska (do 40 m, razy mnożnik zasięgu szczegółów): prostszą na niskiej i średniej, dokładną na wysokiej i ultra. Dalej stoją dawne proste modele.
- `src/world/gotowe.js` podmienia geometrię w miejscu po pobraniu plików. Bez nich i w testach zostają proste modele.
- Kolizje, rozmieszczenie i wysokość siedzisk są bez zmian.
- Nowy model: wpis w `CELLS` (oba skrypty) i `MODELS`, potem `readyModel()` i `readyLod()` tam, gdzie jest rysowany.

## Elementy elewacji

Robi je `scripts/modele/elewacja.mjs <folder z GLB>` → `public/modele/elewacja.dat`, a podmienia `readyWall()` w `gotowe.js`: na wysokiej i ultra, do 45 m razy zasięg szczegółów. Na niskiej, średniej i z daleka stoi nasz prosty model. Nowy element: wpis w `MODELS` skryptu i w `NEAR` tam, gdzie jest rysowany.

| W grze | Model | Autor | Licencja | Zmiany |
|---|---|---|---|---|
| kuta balustrada balkonów kamienic | [Metal Railing Modular](https://sketchfab.com/3d-models/metal-railing-modular-2048px2-fe569b1c83ba4daab50787c9e4bb181f) | Mark Peters | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | z 14 tys. trójkątów na 804 (ultra) i 452 (wysoka) razem z bokami, bez tekstur |
| kamienne tralki balkonów MDM | [Balustrade Balcony](https://sketchfab.com/3d-models/balustrade-balcony-83bf8e57aba441de9f2a9ef7442db59d) | Esther3D | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | jedna tralka, z 1080 trójkątów na 120 (ultra) i 48 (wysoka), bez tekstur |

## Meble uliczne

Dane robi `node scripts/modele/meble.mjs <folder z GLB>` → `public/modele/meble.dat` (bez tekstur, barwa w wierzchołkach). Podmienia je `readyWall()` z `src/world/gotowe.js`, więc materiał i liczba rysowanych siatek zostają. Na niskiej i średniej, z daleka i bez pliku stoją nasze proste modele. Szyby, plakaty i rozkład są nasze.

| W grze | Model | Autor | Licencja | Zmiany |
|---|---|---|---|---|
| wiata przystankowa | [Modern Bus Stop Shelter](https://sketchfab.com/3d-models/modern-bus-stop-shelter-2904d92a65b947e7bed44319bc320e84) | Ottto3d | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | z 4840 trójkątów na 996, poszerzona do 4,4 m, odbita w lewo–prawo, bez śrub, map i napisów, własne kolory |
| hydrant | [Fire hydrant](https://sketchfab.com/3d-models/fire-hydrant-0ee448662c3d47d2887e92f15ac71c78) | Just8 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | bez łańcucha, 1030 i 1499 trójkątów, barwa w wierzchołkach |
| skrzynka elektryczna | [Electrical box - FREE](https://sketchfab.com/3d-models/electrical-box-free-383a234d6d80421fbe67080048cbbc70) | Mathieu Godard | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 499 i 1399 trójkątów, znaki z tekstury zgubione, nasza tabliczka |
| latarnia parkowa | [Spherical Street Lamp](https://sketchfab.com/3d-models/spherical-street-lamp-08e4ea61b1134cf0865926e06dc6ed59) | Alex.Latigun | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | z 17 888 trójkątów sam profil słupa (160 i 408), klosz nasz, wyższa |
| kubeł 120 l | [Garbage Bin](https://sketchfab.com/3d-models/garbage-bin-9044ac8d545747e3959278fbe36fce8b) | Daniil Kulinich | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | z 85 632 trójkątów na 856 i 1196, bez znaku i numerów |
| zapora drogowa | [Barrier & Traffic Cone Pack](https://sketchfab.com/3d-models/barrier-traffic-cone-pack-23c4dfca76a24bf0b21894847867af2a) | Sabri Ayeş | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | jedna zapora z paczki, 678 i 1032 trójkąty, czerwono-biała |
| rower przy stojaku i w wypożyczalni | [Bicycle Collection Free](https://sketchfab.com/3d-models/bicycle-collection-free-980b7f6ddcfb434cbd347d919ddbef06) | Nicholas-3D | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | jeden rower z paczki, z 72 104 trójkątów na 2131 i 3396, opony, szprychy i łańcuch nasze |
| zaparkowana hulajnoga | [Electric Scooter (Low-poly, game-ready)](https://sketchfab.com/3d-models/electric-scooter-low-poly-game-ready-e22bffc784b04a93acc83599fa7a81c0) | Delandi | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | z 16 469 trójkątów na 2204 i 3098, kierownica nasza, bez napisów, barwy zmyślonych wypożyczalni |

Liczby trójkątów: wysoka i ultra. Nie weszły: światła drogowe (nasze mają układ i komory jak w Warszawie), pachołek (nasz prosty zachowuje biały pas), kubły Toter (amerykański kształt), bariery z napisem policji.

## Drzwi, anteny i talerze

W `public/modele/meble.dat` (`node scripts/modele/meble.mjs <folder z GLB>`), z bliska na wysokiej i ultra. Dalej i na niższych ustawieniach zostają nasze proste modele, a skrzydła bram rysuje shader elewacji.

| W grze | Model | Autor | Licencja | Zmiany |
|---|---|---|---|---|
| skrzydła bram kamienic | [Old_Door_Blue](https://sketchfab.com/3d-models/old-door-blue-5ab1321da2b74521bbf9c1baa47ad496) | goodronx | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 613 trójkątów na wysokiej, 824 na ultra, sześć stonowanych kolorów zamiast niebieskiego |
| antena na dachu | [Antenna_Roof_TV - 5MB](https://sketchfab.com/3d-models/antenna-roof-tv-5mb-2bcae1a760d641339eb1ad63e1f7cf89) | Mehdi Shahsavan | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 1313 i 2085 trójkątów, jedna barwa |
| talerz na dachu | [Satellite Dish](https://sketchfab.com/3d-models/satellite-dish-c40081238c7645009a1a883803eba786) | Whostea | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | z 32 tys. trójkątów na 1135 i 1914, bez znaku na czaszy, na naszym maszcie |

Rury spustowe, gzymsy, kominy, domofony i kraty zostały nasze: leżą w połączonych siatkach kafli albo w shaderze elewacji, więc osobne modele dołożyłyby rysowania.

## Wrona i kot

Dane robi `node scripts/modele/zwierzeta.mjs <folder z GLB>` → `src/people/wrona-dane.js` i `public/modele/kot.dat`. Barwa z tekstury siedzi w wierzchołkach.

| W grze | Model | Autor | Licencja | Zmiany |
|---|---|---|---|---|
| wrona w co trzecim stadzie gołębi | [Crow](https://sketchfab.com/3d-models/crow-45a169ef98804f06a9b7a4af1a04d6f9) | zixisun02 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | z 5690 trójkątów na 800, skrzydła w locie nasze |
| kot na podwórku | [An Animated Cat](https://sketchfab.com/3d-models/an-animated-cat-aec25699660043a29595f9572149d1e8) | Evil_Katz | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | z 7372 trójkątów na 1100, bez wąsów, ruch zapisany w 24 klatkach |
| klimatyzator na ścianie (`src/world/klimatyzator-dane.js`) | [Lowpoly Air Conditioner Outdoor Unit](https://sketchfab.com/3d-models/lowpoly-air-conditioner-outdoor-unit-cbb20b6c0e0f4312bce9ceb0a6bedcd8) | l0wpoly | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | barwa przeniesiona z tekstury na 100 trójkątów, bez znaku producenta, kratka wentylatora nasza |

Golden retriever i jamnik nie weszły: wszystkie psy mają wspólną siatkę i kości (`dog-rig.js`), a pobrane modele mają inną budowę, więc straciłyby chód.

## Gołąb, telefon i kubek

Dane robi `scripts/modele/drobne.mjs <folder z GLB>` → `src/people/drobne-dane.js`, teksturę gołębia `scripts/modele/golab.py`. Rysują: `birds.js` (gołąb: 900 trójkątów do 14 m, dalej 260), `rzeczy.js` (telefon i kubek w dłoni; z daleka prostsze).

| W grze | Model | Autor | Licencja | Zmiany |
|---|---|---|---|---|
| gołąb | [Pigeon](https://sketchfab.com/3d-models/pigeon-ddd5ef4a94eb4159937a9de25c45697c) | kenchoo | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | z 6928 trójkątów na 900 i 260, tekstura 512 px (27 kB), w locie nasze rozłożone skrzydła |
| telefon w dłoni | [Smart Phone (School Project)](https://sketchfab.com/3d-models/smart-phone-school-project-5134059a9eb844c1b106e4cb7eafd88c) | Ole Gunnar Isager | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | z 475 trójkątów na 135, bez napisu na obudowie, wymiary 7,3 × 15 cm |
| kubek z kawą | [Coffee Shop Cup](https://sketchfab.com/3d-models/coffee-shop-cup-37e6805f2b7a4158a1d61fe75f8e2a33) | David Zerba | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | przekrój modelu obrócony wokół osi: z 5760 trójkątów na kilkaset |

## Wyposażenie stacji metra

Robi je `scripts/modele/metro.mjs <folder z GLB>` → `public/modele/metro.dat`, a ustawia `src/underground/metro-modele.js` (listy miejsc: `centrumPlaces`, `m1Places`, `hallPlaces`). Każdy model ma dwie wersje: lżejszą na niskiej i średniej, dokładniejszą na wysokiej i ultra. Tekstury zastępuje jedna barwa na część; świecące rurki lamp mają kod 1. Modele są na licencji [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/):

| W grze | Model | Autor | Zmiany |
|---|---|---|---|
| świetlówki pod stropem peronów i w dojściach | [Fluorescent Light Fixtures - 4x 4096px²](https://sketchfab.com/3d-models/fluorescent-light-fixtures-4x-4096px2-2a05034d61dc49bf81b33de44add7aa8) | Mark Peters | dwie z czterech opraw, uproszczone, bez tekstur |
| ławki na peronach stacji Centrum | [Station Bench](https://sketchfab.com/3d-models/station-bench-68e1c476459e455bb4e43afcea98bd9f) | Prem Mane | uproszczona, wymiary dopasowane do kolizji |
| szafki hydrantowe | [Fire Hose Cabinet](https://sketchfab.com/3d-models/fire-hose-cabinet-befe18817b094900ad2290654f655cb8) | RED2000 | uproszczona, bez szyby i napisów |
| skrzynki elektryczne | [Electrical Panel](https://sketchfab.com/3d-models/electrical-panel-75367f3627374636ad1d9ad858a66c6b) | Prstk | uproszczone, szare, bez napisów |
| głośniki sufitowe | [Ceiling Speaker](https://sketchfab.com/3d-models/ceiling-speaker-58580cd22a144b64b2aa9873d429a0b5) | spy_dogg | uproszczony |
| kamery kopułkowe | [Security Cameras (Low Polygon / Game Ready)](https://sketchfab.com/3d-models/d7ff3d89fcda42f189064a7b2eadabd1) | Renend Studio | jedna z dwóch kamer, uproszczona |

## Modele na spoty i w okolice Zamku

Trzy zestawy modeli (CC BY 4.0), autorzy, wymiary i krawędzie: [spoty-modele.md](spoty-modele.md).

## Powalony pień w Parku Świętokrzyskim (Poly Haven, CC0)

Dwa skany z Poly Haven, licencja CC0 (https://polyhaven.com/license), pobrane przez api.polyhaven.com jako glTF 1K (4,9 MB, sumy MD5 zgodne; surowe pliki leżą poza repozytorium):

| Klucz | Model | Autor | Trójkąty: oryginał → trzy poziomy | Zmiany |
|---|---|---|---|---|
| `pien` | [Dead Tree Trunk](https://polyhaven.com/a/dead_tree_trunk) | Rob Tuytel | 101802 → 8999, 2597, 519 | wyprostowany łuk, długość 6,7 m, wierzch na 0,5 m |
| `pniak` | [Tree Stump 01](https://polyhaven.com/a/tree_stump_01) | Rob Tuytel | 41046 → 2997, 996, 269 | ściółka spłaszczona do ziemi, wysokość 0,42 m |
| `polana` | własny model trzech kloców | – | 432, 144, 72 | kora ze skanu pnia, słoje narysowane w `pien.py` |

Robi je `node scripts/modele/pien.mjs <folder ze skanami> <folder roboczy>` (siatki, cień z zagłębień) i `python3 scripts/modele/pien.py` (tekstura): `public/modele/pien.dat` (0,2 MB, format `spoty.dat`) i `pien.webp` (0,3 MB, 1024 × 2048). Rysuje `src/world/pien.js`: poziomy zmieniają się 18 i 56 m od środka, dalej niż 236 m pień znika; miejsca i wymiary bierze z opisu spotu w `landmarks/spoty.js`.

## Modele z teksturą (Poly Haven i jeden z Poly Pizza)

Prawie wszystkie z Poly Haven na licencji CC0 (https://polyhaven.com/license), pobrane przez api.polyhaven.com jako glTF 1K, sumy MD5 zgodne. Uproszczone programem meshoptimizer (MIT), tekstury zapisane jako WebP.

Uznanie autorstwa: „Garbage” (`pojemnik-240l`), autor Poly by Google, licencja CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/), źródło https://poly.pizza/m/0QdIPYIA_qe, model zmieniony.

Razem 28 modeli: pobieranie 4.27 MB, na karcie ok. 49 MB (obliczone: RGBA z mipmapami i siatki).

### Jak używać

- Jeden materiał i jeden atlas na plik, więc każda siatka to jedno wywołanie rysowania i nadaje się do `InstancedMesh`.
- Metry, oś y w górę, spód na y = 0, środek w x i z. Krzesła i ławka stoją przodem do +z (oparcie od −z). Modele „sciana” mają tył na z = 0 i patrzą w +z.
- Tekstury: `map` (barwa), `normalMap`, a w jednym obrazie ARM: R zacienienie, G chropowatość, B metal. Format `EXT_texture_webp`, czyta go `GLTFLoader`.
- Materiał po wczytaniu to `MeshStandardMaterial`; światło i połysk gry daje `src/world/modele.js`.
- Stolik i krzesło mają prawdziwe wymiary, więc gości trzeba posadzić według nowej wysokości siedziska.
- Powtórzenie całości: `node narzedzia/buduj.mjs [nazwy]`, potem `node narzedzia/sprawdz.mjs`.

### Modele

| Model | Autor | Licencja | Trójkąty przed → po | Wymiary x × y × z (m) | Plik (KB) | Karta (MB) | Punkt | Uwagi |
|---|---|---|---|---|---|---|---|---|
| [outdoor_table_chair_set_01](https://polyhaven.com/a/outdoor_table_chair_set_01) | James Ray Cock | CC0 | 9828 → 5198 | krzeslo 0.47 × 0.86 × 0.60; stol 0.69 × 0.73 × 0.69 | 325 | 4.5 | dol | dwie siatki: „krzeslo” i „stol”, wspólny materiał |
| [plastic_monobloc_chair_01](https://polyhaven.com/a/plastic_monobloc_chair_01) | Kuutti Siitonen | CC0 | 3356 → 2000 | 0.64 × 0.88 × 0.63 | 116 | 0.9 | dol |  |
| [wooden_picnic_table](https://polyhaven.com/a/wooden_picnic_table) | Ulan Cabanilla | CC0 | 10210 → 3599 | 2.24 × 0.74 × 3.02 | 191 | 4.4 | dol |  |
| [standing_chalkboard_01](https://polyhaven.com/a/standing_chalkboard_01) | ParzivalCG | CC0 | 2372 → 1500 | 0.92 × 1.51 × 0.76 | 87 | 2.2 | dol |  |
| [modular_street_seating](https://polyhaven.com/a/modular_street_seating) | Stuart Attenborrow | CC0 | 25156 → 5000 | 2.08 × 0.87 × 0.67 | 268 | 4.5 | dol | ławka złożona z modułów (w źródle leży w częściach) |
| [utility_box_01](https://polyhaven.com/a/utility_box_01) | James Ray Cock | CC0 | 4404 → 2200 | 0.52 × 1.12 × 0.43 | 113 | 2.2 | dol | przemalowana na szaro, usunięty napis DANGER |
| [utility_box_02](https://polyhaven.com/a/utility_box_02) | James Ray Cock | CC0 | 6268 → 2600 | 0.92 × 1.12 × 0.43 | 131 | 2.2 | dol | jw. |
| [power_box_01](https://polyhaven.com/a/power_box_01) | Rico Cilliers, Yann Kervran | CC0 | 21272 → 2200 | 0.35 × 0.50 × 0.11 | 101 | 0.9 | sciana | drzwi zamknięte, wnętrze i nazwa producenta usunięte |
| [concrete_road_barrier_02](https://polyhaven.com/a/concrete_road_barrier_02) | Amal Kumar | CC0 | 23822 → 2200 | 1.56 × 1.11 × 0.44 | 122 | 2.2 | dol |  |
| [security_camera_01](https://polyhaven.com/a/security_camera_01) | Alexander Otterbeck, Yann Kervran | CC0 | 13571 → 3250 | 0.17 × 0.28 × 0.55 | 130 | 0.9 | sciana | usunięta nazwa i szybka przed obiektywem |
| [planter_box_01](https://polyhaven.com/a/planter_box_01) | James Ray Cock | CC0 | 8094 → 3400 | 0.91 × 0.42 × 0.41 | 167 | 2.3 | dol |  |
| [planter_box_02](https://polyhaven.com/a/planter_box_02) | James Ray Cock | CC0 | 10944 → 4200 | 1.25 × 0.45 × 0.47 | 199 | 2.3 | dol |  |
| [planter_box_03](https://polyhaven.com/a/planter_box_03) | James Ray Cock | CC0 | 13112 → 4800 | 0.91 × 0.85 × 0.66 | 223 | 2.3 | dol |  |
| [planter_pot_clay](https://polyhaven.com/a/planter_pot_clay) | Amal Kumar | CC0 | 3080 → 1250 | 0.27 × 0.22 × 0.26 | 51 | 0.8 | dol |  |
| [potted_plant_04](https://polyhaven.com/a/potted_plant_04) | James Ray Cock | CC0 | 8929 → 5078 | 0.17 × 0.27 × 0.18 | 177 | 1.0 | dol |  |
| [exterior_aircon_unit](https://polyhaven.com/a/exterior_aircon_unit) | Monsta3D | CC0 | 18986 → 5750 | 0.80 × 0.93 × 0.37 | 234 | 2.3 | sciana | czysta wersja; na dole zwisa rurka odpływu |
| [plastic_crate_02](https://polyhaven.com/a/plastic_crate_02) | Fabi_G | CC0 | 5840 → 3438 | 0.51 × 0.25 × 0.41 | 147 | 0.9 | dol | barwa żółta wpisana w teksturę |
| [barrel_03](https://polyhaven.com/a/barrel_03) | Serhii Khromov | CC0 | 1473 → 1473 | 0.63 × 0.93 × 0.64 | 90 | 2.2 | dol |  |
| [cardboard_box_01](https://polyhaven.com/a/cardboard_box_01) | Rahul Chaudhary | CC0 | 16952 → 1874 | 0.39 × 0.34 × 0.52 | 74 | 0.9 | dol |  |
| [trashbag](https://polyhaven.com/a/trashbag) | Benny Weimer | CC0 | 4482 → 3124 | 0.53 × 0.57 × 0.46 | 108 | 0.9 | dol |  |
| [old_tyre](https://polyhaven.com/a/old_tyre) | MP | CC0 | 2880 → 1500 | 0.60 × 0.60 × 0.17 | 69 | 0.9 | dol |  |
| [modular_metal_gutter](https://polyhaven.com/a/modular_metal_gutter) | Maxim Domnin | CC0 | 16490 → 10619 | 12 części, wymiary niżej | 353 | 1.1 | dol | 12 osobnych części, każda z własnym środkiem |
| [wine_bottles_01](https://polyhaven.com/a/wine_bottles_01) | Rico Cilliers, Jurita Burger | CC0 | 28848 → 4646 | bordeaux 0.07 × 0.30 × 0.08; alsace 0.07 × 0.33 × 0.07; burgundy 0.08 × 0.31 × 0.08; champagne 0.08 × 0.32 × 0.08 | 135 | 0.9 | dol | 4 osobne butelki; szkło jest nieprzezroczyste, etykiety są zmyślone |
| [watering_can_metal_01](https://polyhaven.com/a/watering_can_metal_01) | Charles Nderitu | CC0 | 11837 → 2750 | 0.19 × 0.20 × 0.45 | 123 | 0.9 | dol |  |
| [plastic_broom](https://polyhaven.com/a/plastic_broom) | L | CC0 | 18736 → 2199 | 0.42 × 1.20 × 0.57 | 105 | 0.9 | dol | usunięta nazwa |
| [wooden_ladder](https://polyhaven.com/a/wooden_ladder) | Miroslav Turura | CC0 | 8492 → 1799 | 0.96 × 1.33 × 0.50 | 123 | 0.9 | dol |  |
| [pojemnik-240l](https://poly.pizza/m/0QdIPYIA_qe) | Poly by Google | CC BY 3.0 | 848 → 848 | 0.58 × 1.07 × 0.73 | 43 | 0.0 | dol | bez tekstur, materiały gry w wierzchołkach; zmienione proporcje i barwy |
| [paleta-st](https://www.sharetextures.com/models/equipments/pallet-1) | Taha Arslan, ShareTextures | CC0 | 16764 → 2000 | 1.20 × 0.18 × 1.20 | 160 | 2.3 | dol | drewno odbarwione z pomarańczowego na szare |

Części rynny: `modular_metal_gutter_outlet` 0.15 × 0.40 × 0.26 (851 tr.); `modular_metal_gutter_coupler` 0.16 × 0.15 × 0.16 (440 tr.); `modular_metal_gutter_funnel` 0.34 × 0.36 × 0.34 (1758 tr.); `modular_metal_gutter_bend` 0.16 × 0.34 × 0.35 (915 tr.); `modular_metal_gutter_bracing` 0.20 × 0.10 × 0.28 (1947 tr.); `modular_metal_gutter_gutter_plug` 0.01 × 0.14 × 0.39 (260 tr.); `modular_metal_gutter` 1.51 × 0.14 × 0.39 (358 tr.); `modular_metal_gutter_gutter_bracing` 0.04 × 0.48 × 0.40 (350 tr.); `modular_metal_gutter_corner` 1.51 × 0.14 × 1.51 (654 tr.); `modular_metal_gutter_shower_receiver` 0.42 × 0.31 × 0.39 (1930 tr.); `modular_metal_gutter_gutter_coupler` 0.03 × 0.15 × 0.39 (722 tr.); `modular_metal_gutter_section` 0.16 × 1.00 × 0.16 (434 tr.).

### Odrzucone

| Model | Dlaczego |
|---|---|
| dining_chair_02 | pikowane krzesło z jadalni, nie na ulicę |
| bar_chair_round_01 | stołek ze skórą i rzeźbieniem, wnętrze pubu |
| round_wooden_table_01 | stylizowany stół salonowy |
| side_table_tall_01 | antyczny stolik pod kwiaty |
| painted_wooden_bench | wiejska ławka domowa |
| metal_trash_can | amerykański kubeł z blachy |
| street_lamp_01 | latarnia gazowa, w tej części miasta takich nie ma |
| street_lamp_02 | jw., wersja ścienna |
| fire_hydrant | inny typ niż polski hydrant nadziemny |
| water_manhole_cover | napis WATER i obcy wzór |
| ceramic_pot | to garnek kuchenny, nie donica |
| wooden_crate_01 | kufer z linami, nie skrzynka |
| wooden_bucket_01 | wiadro ze studni |

## Sklep z częściami AUTO-GRAT (Poly Haven, CC0)

`public/modele/warsztat.glb` (skrypt `scripts/modele/warsztat.py` i `.mjs`): modele z Poly Haven, licencja CC0 (https://polyhaven.com/license), z publicznych kopii `zuujis-cc0/polyhaven-models-*` na GitHubie. Nazwy modeli są nazwami siatek w pliku i na polyhaven.com. Tekstury podłogi i ścian `public/img/warsztat`: `concrete_floor_worn_001`, `beige_wall_001` (Poly Haven, CC0). `witryna.webp` to zdjęcie naszego wnętrza. Króćce i silnik (`src/misje/auto/modele.js`) są własne.

## Plan filmowy (Poly Haven, CC0)

`public/modele/plan.glb` (`scripts/modele/warsztat.py` i `.mjs` z ostatnim argumentem `plan`): `vintage_video_camera`, `portable_searchlight`, `folding_wooden_stool` i `Megaphone_01` (także megafon Oskara w „Proteście o nic”) z Poly Haven, licencja CC0 (https://polyhaven.com/license), z publicznych kopii `zuujis-cc0/polyhaven-models-*` na GitHubie. Kartony to `cardboard_box_01`, który był już w grze.

`public/modele/scenografia.glb` (te same skrypty, ostatni argument `scenografia`): czajnik `vintage_electric_kettle`, `ArmChair_01`, `Television_01`, `hand_truck`, `WetFloorSign_01`, `portable_generator`, `flood_lights`, `croissant`, `plastic_thermos`, `strawberry_chocolate_cake`, `tea_set_01`, `clipboard`, `vintage_suitcase`, `wooden_crate_02`, `painted_wooden_table` i `ornate_mirror_01` z Poly Haven, licencja CC0 (https://polyhaven.com). Ściana mieszkania, namiot, tor kamery, kaloryfer, tyczka i blenda są zrobione w kodzie, bo na wolnej licencji nie znalazłem pasujących.

## Śniadaniownia „Baked” (Poly Haven, CC0)

`public/modele/baked.glb` (`scripts/modele/warsztat.py` i `.mjs` z ostatnim argumentem `baked`): `painted_wooden_chair_01`, `croissant`, `carrot_cake`, `jug_01`, `ceramic_vase_01`, `wooden_cutting_board`, `lemon` oraz filiżanka, spodek i talerz z `tea_set_01`. Nazwy w skrypcie są nazwami modeli na polyhaven.com, licencja CC0 (https://polyhaven.com/license), pobrane z publicznych kopii `zuujis-cc0/polyhaven-models-*` na GitHubie. Tablica `standing_chalkboard_01`, skrzynie `planter_box_02` i rośliny `potted_plant_04` były już w grze. Jajecznicę, naleśniki, telefony i terminal składa `src/misje/randka/aktorzy.js`, bo takich drobnych modeli na wolnej licencji nie było.

## Buda z kebabem (Poly Haven, Google Scanned Objects, MakeHuman)

- **`public/modele/kebab.json`** (0,5 MB): bułki `hamburger_buns`, deska `wooden_cutting_board` i cebula `yellow_onion` z [Poly Haven](https://polyhaven.com) (CC0, pobrane z kopii `zuujis-cc0/polyhaven-models-food-and-kitchen` na GitHubie), ścierka `Cole_Hardware_Dishtowel_Red` z [Google Scanned Objects](https://research.google/blog/scanned-objects-by-google-research-a-dataset-of-3d-scanned-common-household-items/) (Google LLC, CC BY 4.0, z kopii `kevinzakka/mujoco_scanned_objects`; siatka uproszczona), ręka z kośćmi palców z [MakeHuman](https://github.com/makehumancommunity/makehuman) (`base.obj` i domyślny szkielet, CC0).
- **`public/modele/kebab-barwa.webp`, `kebab-relief.webp`** (razem 1,1 MB): atlas powierzchni. Mięso, plastry warzyw, placek, kafle i rękawiczki liczy skrypt, reszta to tekstury powyższych modeli.
- **Jak zrobić od nowa:** `scripts/modele/kebab-atlas.py`, `kebab.py`, potem `kebab.mjs` (sposób użycia na początku plików). Pola atlasu powtarza `POLA` w `src/misje/kebab/material.js`.
- **Czego nie wzięto:** składniki KayKit (zbyt kreskówkowe z tak bliska) i dłonie z WebXR Input Profiles (MIT, ale bez przedramion). Gotowego rożna, warzyw w plastrach ani pojemników gastronomicznych na otwartej licencji nie było w tych zbiorach, więc składa je `lada.js`.

## Hotel „Mariola” (Poly Haven, CC0)

- **`public/modele/hotel.glb`** (`scripts/modele/warsztat.py` i `.mjs` z ostatnim argumentem `hotel`): `Chandelier_01`, `ClassicConsole_01`, `ClassicNightstand_01`, `CoffeeCart_01`, `all_purpose_cleaner`, `binder_notebook`, `brass_pot_01`, `brass_vase_01`, `brass_vase_03`, `coffee_table_round_01`, `dining_chair_02`, `electric_stove`, `fancy_picture_frame_01`, `fire_alarm`, `hanging_industrial_lamp`, `hanging_picture_frame_02`, `industrial_pastic_container`, `industrial_wall_lamp`, `long_life_food`, `marble_bust_01`, `metal_trash_can`, `mid_century_lounge_chair`, `modern_wooden_cabinet`, `modular_industrial_pipes_01`, `multi_cleaner_5_litre`, `pot_enamel_01`, `potted_plant_02`, `power_box_01`, `retro_multimeter`, `side_table_tall_01`, `sofa_02`, `television_02`, `throw_pillows_01`, `utility_box_01`, `vintage_radio_transceiver`. Licencja CC0 (https://polyhaven.com/license), z publicznych kopii `zuujis-cc0/polyhaven-models-*` na GitHubie; autor każdego modelu jest na `https://polyhaven.com/a/<nazwa>`.
- **`public/modele/zaplecze.glb`** (te same skrypty z argumentem `zaplecze`), sprzęty z zaplecza i maszynowni, Poly Haven, CC0: `small_plastic_torch`, `metal_tool_chest`, `old_military_compressor`, `drill_press_01`, `ladder_sectioned_01`, `pipe_wrench`, `caged_hanging_light`, `security_camera_02`, `utility_box_02`, `Barrel_01`, `Barrel_02`, `barrel_03`, `cement_bag`, `metal_jerrycan`, `trashbag`, `tool_cart`, `worn_metal_rack`, `bench_vice_01`, `drawer_cabinet`, `rubber_boots`, `hand_truck`, `vintage_electric_kettle`, `metal_office_desk`.
- **`public/img/mariola/tex`** (`scripts/modele/hotel-tekstury.py`), tekstury Poly Haven, CC0: trawertyn = `marble_01`, marmur = `slab_tiles`, orzech = `sapele_veneer`, wisnia = `lacquered_cherry_wood`, wykladzina = `dirty_carpet`, aksamit = `velour_velvet`, frotte = `terry_cloth`, len = `rough_linen`, kafle = `long_white_tiles`, gres = `terrazzo_tiles`, lamperia = `painted_concrete`, tynk = `white_plaster_02`, gips = `white_stucco`, posadzka = `garage_floor`, skora = `brown_leather`, blacha = `green_metal_rust`, beton = `dirty_concrete`, ryfel = `metal_plate`, odrapana = `peeling_painted_wall`.
- **`src/misje/mariola/litery.json`**: litery szyldu z kroju Gentilis (SIL Open Font License 1.1, w pliku z przykładów three.js).
