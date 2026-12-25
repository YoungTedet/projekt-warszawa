# Gotowe modele w grze: źródła i licencje

Prawie wszystkie z Poly Haven na licencji CC0 (https://polyhaven.com/license), pobrane przez api.polyhaven.com jako glTF 1K, sumy MD5 zgodne. Uproszczone programem meshoptimizer (MIT), tekstury zapisane jako WebP.

Uznanie autorstwa: „Garbage” (`pojemnik-240l`), autor Poly by Google, licencja CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/), źródło https://poly.pizza/m/0QdIPYIA_qe, model zmieniony.

Razem 28 modeli: pobieranie 4.27 MB, na karcie ok. 49 MB (obliczone: RGBA z mipmapami i siatki).

## Jak używać

- Jeden materiał i jeden atlas na plik, więc każda siatka to jedno wywołanie rysowania i nadaje się do `InstancedMesh`.
- Metry, oś y w górę, spód na y = 0, środek w x i z. Krzesła i ławka stoją przodem do +z (oparcie od −z). Modele „sciana” mają tył na z = 0 i patrzą w +z.
- Tekstury: `map` (barwa), `normalMap`, a w jednym obrazie ARM: R zacienienie, G chropowatość, B metal. Format `EXT_texture_webp`, czyta go `GLTFLoader`.
- Materiał po wczytaniu to `MeshStandardMaterial`; światło i połysk gry daje `src/world/modele.js`.
- Stolik i krzesło mają prawdziwe wymiary, więc gości trzeba posadzić według nowej wysokości siedziska.
- Powtórzenie całości: `node narzedzia/buduj.mjs [nazwy]`, potem `node narzedzia/sprawdz.mjs`.

## Modele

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

## Odrzucone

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
