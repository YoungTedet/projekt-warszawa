# Złota, Chmielna, Emilii Plater, Zielna i Pasaż Wiecha: źródła i uproszczenia

Zdjęcia z Wikimedia Commons służyły tylko do oglądania; żadne nie trafiło do aplikacji. Nie korzystano z Google Maps ani Street View.

## Źródła (nazwy plików w Wikimedia Commons)

- Zielna: `Zielna_Street_buildings_Warsaw_2024_aerial.jpg`, `PAST_building_in_Warsaw.jpg`, `PAST1_DSC0052.JPG`, `Budynek_przy_ul._Zielnej_37_w_Warszawie_2025.jpg`, `Główna_siedziba_FWPN_w_Warszawie.jpg`, `Bank_of_China_in_Warsaw_(1).jpg`, `Zielna_Warschau_UEFA_Euro_2012_DSC_1801.JPG`, `Ulica_Zielna_w_Warszawie_2023.jpg`
- Emilii Plater: `47_Emilii_Plater_Street_Warsaw_2022.jpg`, `Ulica_plater_36.jpg`, `Igrek_Warsaw_2023_aerial.jpg`
- Złota: `Budynek_przy_ul._Złotej_62_w_Warszawie_2021.jpg`, `Ul._Złota_od_Jana_Pawła_II,_Warszawa.jpg`, `Złota_61_i_63_od_południa.jpg`, `Złota_65_65a_warszawa.jpg`, `Budynek_Assicurazioni_Generali_Trieste_ul._Złota_7.jpg`, `Relax_cinema,_February_2026,_Złota_8,_Warsaw.jpg`
- Pasaż Wiecha i Chmielna: `2024_Warszawa_pasaż_Wiecheckiego_„Wiecha”,_1.jpg` (oraz `_3`, `_4`), `2026_…-Chmielna,_1.jpg` (oraz `_2`), `2025_Warszawa_Chmielna,_2.jpg`, `Mural,_ul._Chmielna_98_od_al._Jana_Pawła,_Warszawa.jpg`, `Ul._Chmielna_30,_Warszawa_(2).jpg`, `Ul._Chmielna_28,_Warszawa_(1).jpg`, `Ul._Chmielna_26,_Warszawa_(1).jpg`

Z OpenStreetMap: obrysy, piętra, przejścia pod budynkami (`tunnel=building_passage`), lokale (pod zmyślonymi nazwami).

## Przybliżone

- Wysokości pięter, gzymsów i okien na Zielnej 37, 37A, 39 i 41/43, rozstaw słupów nad ul. Bagno i żeber szklanego sklepienia.
- Kolory tynków w `KNOWN`; wysokości kamienic Chmielna 24–32, Złota 7, 65 i 65A oraz Jasna 1 (OSM podaje tylko piętra).
- Podział balkonów Emilii Plater 47, cofnięte piętro Emilii Plater 36, podział brył Relaxu, rozstaw i liczba masztów w Pasażu Wiecha.
- Wnętrza bram Chmielna 24, 28 i Emilii Plater 36 uogólnione ze zdjęć bram pod numerami 26 i 30. Szerokość i wysokość prześwitów przyjęte.

## Wymyślone

- Treść i grafika wszystkich reklam oraz muralu: „Wisła po zmroku” (Chmielna 98), „Leżak” (Relax), „Teatr pod Sufitem” (Śliska 10), żurawie (Igrek), szyldy na pawilonie Chmielnej 98.
- Położenie skrzynek na listy, gablot, szafek gazowych i lamp w bramach.
- Klimatyzatory, rury spustowe i rzeczy na balkonach (`world/drobiazgi.js`).

## Pasaż Wiecha od nowa (28 grudnia 2026)

Kod: `src/landmarks/pasaz-wiecha.js` (układ i kolizje), `decor/pasaz-wiecha.js` (rysunek), `decor/pasaz-druk.js` (nadruki), pnącza `buildClimbers` w `world/hedge.js`, płyty w `PAVING` (`world/surface.js`).

Skąd wiemy, co tam stoi:

- Film spacerowy „Warszawa Nocą” (YouTube `gMDWYnrQCqk`, 10:45–11:40 i 42:55–44:50, opublikowany 8 czerwca 2025), tylko oglądany: kształt i wysokość masztów, lampy na pniach, duże jasne płyty dłuższym bokiem w poprzek, pnącza na ciemnej kratownicy z reflektorami w posadzce, żółta ławka-wyspa, podświetlone totemy, kiosk w kolorowe pola, gaj z siatką żarówek, ciemnozielone skrzynie z kwiatami. Tabela: `docs/referencje-filmy-2.md`.
- Zdjęcia przysłane przez Tadeusza (2021) powiedziały, jakiego rodzaju rzeczy stoją w pięciu miejscach: mur z plakatami przy Relaxie, zakład foto, zielone beczki, budki, długie stoły, drewniane altany, płyty z gwiazdami. Nic z nich nie jest odrysowane ani skopiowane: wymiary, układ, napisy i grafiki są nasze.

Wymyślone albo na oko: dokładne miejsca wszystkich przedmiotów, budki i ich szyldy, nazwy lokali („Słój”, „Pod Różą Wiatrów”, „Kawka i Mewa”, „Ryba na ryżu”, „Odbitka”), wszystkie plakaty i wydarzenia, nazwiska na gwiazdach, rzeźby, kolorowe folie na szkle. Maszty stoją co 17 m jak dotąd.

Gotowe modele CC0 z Poly Haven: krzesła i stoliki (`outdoor_table_chair_set_01`), klimatyzatory (`exterior_aircon_unit`). Winorośli ani masztów na wolnej licencji nie znaleźliśmy, więc pnącza rosną z liści naszych żywopłotów.
