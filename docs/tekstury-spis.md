# Spis tekstur: co z czego jest zrobione

Stan z 25 grudnia, kopia „polacz” (światło z chmury, porcja 9, próby wyłączone). Spis powstał z czytania kodu, bez oglądania w grze; odległości to ocena na podstawie położenia przedmiotów, nie pomiar.
Wiersz to rodzaj rzeczy, nie sztuka. „Sam kolor” znaczy, że powierzchnia ma tylko barwę w wierzchołkach, najwyżej z cieniem.

| Co ma dziś | Rodzajów rzeczy |
|---|---|
| zdjęcie | 13 |
| wzór w shaderze, bez zdjęcia | 14 |
| nadruk lub atlas (reszta powierzchni zwykle gładka) | 9 |
| sam kolor | 51 |
| razem | 87 |

Z rzeczy z samym kolorem 49 powinno dostać fakturę; dalekie tło i gołębie jej nie potrzebują.

Nazwy materiałów to pliki w `robocze/obraz/tekstury/gotowe`; „(tMat)” to warstwa, która już jest w `public/tex`.

## A. Ulica i ogródki (część koordynatora)

| Przedmiot | Plik | Dziś | Powinien mieć | Jak blisko | Kto |
|---|---|---|---|---|---|
| Parasol ogródka | world/furniture.js (CAFE) | sam kolor: w próbie `tkaniny` wzór płótna | plotno; maszt drewno-deski | 0,5–2 m | chmura |
| Krzesła i stolik ogródka | world/furniture.js (CAFE) | sam kolor: w próbie `tkaniny` wzór drewna | drewno-deski albo wiklina, stelaż metal-malowany, blat gres | 0,3–2 m | chmura |
| Ławka zwykła i z oparciem | world/furniture.js (BENCH, BACKED) | sam kolor | drewno-deski, nogi zeliwo | 0–1 m, jeździ po niej deska | chmura |
| Murek i siedzisko betonowe | world/furniture.js (LEDGE) | sam kolor: okucie krawędzi też sam kolor | beton (jest w tMat), okucie stal-szczotkowana | 0–1 m, ślizg | chmura |
| Poręcz do ślizgu | world/furniture.js (RAIL) | sam kolor | metal-malowany z przetarciami | 0–1 m, ślizg | chmura |
| Kosz na śmieci | world/furniture.js (BIN) | sam kolor | metal-malowany, obręcze stal-szczotkowana | 0,5–2 m | chmura |
| Słupek uliczny | world/furniture.js (BOLLARD) | sam kolor | zeliwo, malowana kula | 0,5–2 m | chmura |
| Wiata przystankowa | world/furniture.js (SHELTER) | sam kolor: szyby i plakaty osobno | metal-malowany, ławka drewno-deski | 0,5–2 m | chmura |
| Stojak rowerowy, stacja rowerów | world/furniture.js (RACK), street.js (dock) | sam kolor | ocynk, stacja plastik | 1–2 m | chmura |
| Paczkomat | world/furniture.js (LOCKER) | sam kolor | metal-malowany | 0,5–2 m | chmura |
| Kiosk | world/furniture.js (KIOSK) | sam kolor: druk na szybach to kolorowe prostokąty | metal-malowany, gazety papier | 0,5–2 m | chmura |
| Skrzynka pocztowa | world/furniture.js (POST) | sam kolor | metal-malowany | 1–2 m | chmura |
| Słup i tablica reklamowa | world/furniture.js (COLUMN, BILLBOARD) | sam kolor: na nich plakaty z atlasu | podłoże papier i beton, rama metal-malowany | 1–3 m | chmura |
| Latarnia uliczna i parkowa | world/furniture.js (LAMP, PARK_LAMP) | sam kolor | metal-malowany, stopa zeliwo | 0,5–2 m przy podstawie | chmura |
| Hydrant, szafki elektryczne | world/street.js | sam kolor | hydrant zeliwo, szafka plastik | 1–2 m | chmura |
| Donica | world/street.js (planter) | sam kolor | beton (tMat) | 0,5–2 m | chmura |
| Znaki, maszty i sygnalizatory | world/street.js | nadruk lub atlas: tarcze z atlasu, maszty sam kolor | maszty ocynk, obudowy plastik | 1–4 m | chmura |
| Zejścia pod ziemię: murki i dach | world/street.js (entranceModel) | sam kolor | granit (tMat), metal-malowany | 0,5–2 m | chmura |
| Hulajnogi, rowery stojące | world/street.js | sam kolor | guma, metal-malowany, siodło skora | 1–2 m | chmura |
| Potykacz | world/street.js (sandwich) | sam kolor: napis z atlasu | drewno-malowane | 1–2 m | chmura |
| Markizy sklepów | world/shopfront.js (CODE.STRIPES) | wzór w shaderze: paski; splot w próbie `tkaniny` | plotno | 1–3 m | do uzgodnienia: plik mam zmieniony w 2-tkaniny.patch |
| Portale, listwy i kasetony sklepów | world/shopfront.js | sam kolor: napisy z atlasu | drewno-malowane, metal-malowany, plastik | 1–3 m | do uzgodnienia jw. |
| Bramy, drzwi klatek, domofony | world/signs.js (DOOR, CALL) | sam kolor | drewno-malowane, metal-malowany, stal-szczotkowana | 0,5–2 m | chmura |
| Lodziarnia, foodtruck | people/props.js | sam kolor: szyldy z płótna | metal-malowany, plotno | 1–3 m | chmura |
| Koce, futerał, wzmacniacz | people/props.js | sam kolor | bawelna, skora, plastik | 1–3 m | chmura |
| Podwórka: wiata, pojemniki, trzepak, ławki, huśtawka, wieża, piaskownica | world/podworka.js | sam kolor | plastik, metal-malowany, drewno-deski | 0,5–3 m | chmura |
| Podwórka: garaż, trafostacja, palety, przypora, okienka | world/podworka.js | sam kolor | blacha, tynk i cegla (tMat), drewno-deski, rdza | 0,5–3 m | chmura |

## B. Budynki, dachy, zieleń, ziemia (moje)

| Przedmiot | Plik | Dziś | Powinien mieć | Jak blisko | Kto |
|---|---|---|---|---|---|
| Ściany kamienic i bloków | world/facade.js (cityWall) | zdjęcie: tynk, tynk-stary, beton, cegła | bez zmian; druga skala w próbie `tynk` | 0,3 m i dalej | ja |
| Skórki wieżowców | landmarks/decor/skorki.js | zdjęcie: kamień i beton; metalowe panele to sam kolor z podziałem | panele metal-malowany | 0,5 m i dalej | ja |
| Ramy okien, skrzydła, parapety | world/facade.js | wzór w shaderze: kolor i cień | drewno-malowane (stare), plastik (nowe), parapet blacha | 2–6 m | ja |
| Drzwi rysowane na ścianie | world/facade.js | wzór w shaderze: podział na płyciny | drewno-malowane | 0,5–2 m | ja |
| Gzymsy, parapety i opaski z geometrii | world/detal.js, details.js | sam kolor: materiał elewacji, barwa ściany | tynk (tMat), obróbki blacha | 2–6 m | ja |
| Dach z papy, żwiru, betonu, zielony | world/facade.js (surfaceTone) | zdjęcie: papa, beton i trawa ze zdjęć plus wzory | bez zmian | z lotu; 10 m i dalej | ja |
| Dach z blachy i miedzi | world/facade.js (surfaceTone, m 2–3) | wzór w shaderze: rąbki i rdza | blacha | z ulicy 10 m i dalej, z lotu bliżej | ja |
| Dachówka | world/facade.js (surfaceTone, m 4) | wzór w shaderze: podział na dachówki | dachowka | jw. | ja |
| Kominy, centrale, wentylacja, anteny | world/roofs.js | wzór w shaderze: cegła i żaluzje wzorem, reszta gładka | cegla (tMat), ocynk, blacha | z lotu | ja |
| Balkony: płyta i balustrada | world/balconies.js | sam kolor | balustrada zeliwo lub metal-malowany, płyta beton (tMat) | 3 m i dalej | ja |
| Drobiazgi balkonów: parasole, szafki, pranie | world/drobiazgi.js | sam kolor | plotno, plastik, drewno-malowane | 3 m i dalej | ja |
| Rury spustowe, klimatyzatory | world/drobiazgi.js | sam kolor | ocynk, plastik | 0,5–3 m (rury przy ziemi) | ja |
| Wnętrza bram | world/bramy.js | nadruk lub atlas: ściany z płótna; krata i skrzynki sam kolor | metal-malowany, skrzynki rdza | 0,5–2 m | ja |
| Jezdnia, chodniki, krawężniki | world/surface.js | zdjęcie: asfalt, granit, beton, plamy | kostka na opaskach i alejkach (dziś wzór) | 0,3 m | ja |
| Murki, krawędzie i ścianki | world/surface.js (wallMaterial) | zdjęcie: faktura z tMat | bez zmian | 0–1 m, ślizg | ja |
| Trawnik, kępki, kora i liście drzew | world/surface.js, grass.js, trees.js, leaves.js | zdjęcie: trawa, kora, liście | bez zmian | 0,3 m | ja |
| Żywopłoty i rabaty | world/hedge.js, flowers.js | nadruk lub atlas: rabaty ze zdjęć, żywopłot rysowany kartami | bez zmian na razie | 0,5–2 m | ja |
| Szyby | world/glass.js | wzór w shaderze: odbicia i wnętrza | bez faktury; kurz w próbie `szyby` | 1 m i dalej | ja |
| Trakcja tramwajowa: słupy | world/wires.js | sam kolor | ocynk | 1–2 m przy podstawie | ja |
| Fontanny | world/fountains.js | zdjęcie: granit | bez zmian | 0,5–2 m | ja |
| Dalekie tło | world/far.js | sam kolor | bez faktury (setki metrów) | 300 m i dalej | nikt |

## C. Place i landmarki (ozdoby: koordynator)

| Przedmiot | Plik | Dziś | Powinien mieć | Jak blisko | Kto |
|---|---|---|---|---|---|
| Meble placu: fotele, leżaki, stoły | landmarks/decor/plac-meble.js | sam kolor | drewno-deski, metal-malowany, leżak plotno | 0–1 m | chmura |
| Kandelabry, maszty, ławki kręgowe, budowa TR | landmarks/decor/plac-centralny.js | sam kolor: nawierzchnia ma granit | zeliwo, drewno-deski, parkan sklejka lub blacha | 0,5–3 m | chmura |
| Obeliski, głowa z brązu | landmarks/decor/pomniki.js | sam kolor | kamien (tMat), brąz jak zeliwo | 0,5–3 m | chmura |
| Pałac Kultury | landmarks/decor/palac-kultury.js | zdjęcie: kamień | posągi i kraty: kamien, zeliwo | 0,5 m i dalej | chmura |
| Patelnia: ściany, siedziska, poręcze | landmarks/decor/patelnia.js | zdjęcie: posadzka ze zdjęcia, reszta sam kolor | gres, stal-szczotkowana | 0–2 m | chmura |
| Balustrady schodów | landmarks/decor/schody.js | sam kolor | stal-szczotkowana, zeliwo | 0–1 m, ślizg | chmura |
| Rotunda i hotele przy rondzie | landmarks/decor/rondo.js | sam kolor | metal-malowany, gres | 1–5 m | chmura |
| Kebab Lessi | landmarks/decor/lessi.js | sam kolor: szyldy z płótna | metal-malowany, gres, plastik | 0,5–2 m | chmura |
| Budki i windy metra, „motyle” ONZ | landmarks/decor/metro-centrum.js, metro.js | sam kolor | stal-szczotkowana, granit (tMat) | 0,5–2 m | chmura |
| Wiadukt | landmarks/decor/wiadukt.js | sam kolor | beton-lany (tMat) | 1–4 m | chmura |
| Dworzec z zewnątrz, wiaty pętli | landmarks/decor/dworzec-centralny.js | sam kolor | beton-lany (tMat), metal-malowany | 1–6 m | chmura |
| Złote Tarasy, wejścia wieżowców, zwieńczenia | landmarks/decor/zlote-tarasy.js, wejscia-zachod.js, wieze-zachod.js | sam kolor | stal-szczotkowana, metal-malowany | 1 m (wejścia) i dalej | chmura |
| Skatepark Zagroda: deski placu i beton | landmarks/decor/zagroda.js (floorMaterial) | wzór w shaderze: podział na deski i płyty | drewno-deski, beton-lany (tMat) | 0–1 m, cały czas pod deską | ja |
| Skatepark Zagroda: rampy, coping, pomosty | landmarks/decor/zagroda.js | nadruk lub atlas: graffiti na bokach, reszta sam kolor | sklejka, coping stal-szczotkowana | 0–1 m, cały czas pod deską | ja |
| Wykop i siatka budowlana | landmarks/decor/plac-centralny.js, siatki.js | nadruk lub atlas: nadruk siatek | plotno | 2 m i dalej | chmura |

## D. Pod ziemią (moje)

| Przedmiot | Plik | Dziś | Powinien mieć | Jak blisko | Kto |
|---|---|---|---|---|---|
| Granitowa posadzka i ściany | underground/metro-mesh.js (K 1) | zdjęcie: granit | bez zmian | 0,3–2 m | ja |
| Kafle i słupy w pasy | underground/metro-mesh.js (K 2, 3) | wzór w shaderze: podział i fugi | gres | 0,5–2 m | ja |
| Stal, schody ruchome, panele | underground/metro-mesh.js (K 7, 10, 12) | wzór w shaderze: delikatne smugi | stal-szczotkowana | 0–2 m | ja |
| Kasetony perforowane, raster sufitu | underground/metro-mesh.js (K 4, 9) | wzór w shaderze | bez zmian (sufit) | 2–4 m | ja |
| Beton i tynk pod ziemią | underground/metro-mesh.js (K 6, 13) | zdjęcie: beton, tynk | bez zmian | 1–3 m | ja |
| Granatowa farba, podsypka torów | underground/metro-mesh.js (K 5, 11) | wzór w shaderze: szum | metal-malowany, kruszywo jak papa (tMat) | 2–4 m | ja |
| Elementy gładkie (K 0): bramki, ławki, kosze, poręcze | underground/metro-build.js, metro-view.js | sam kolor | stal-szczotkowana, plastik, drewno-deski | 0–2 m | ja |
| Witryny lokali | underground/witryny.js | nadruk lub atlas: wnętrza ze zdjęć jak na ulicy | portale metal-malowany | 1–2 m | ja |
| Pociągi metra: pudło, podłoga, siedzenia | underground/metro-trains.js | sam kolor | lakier gładki, podłoga guma, siedzenia dzianina | 0–2 m | ja |
| Hala Dworca | landmarks/decor/dworzec-hala.js | nadruk lub atlas: napisy i nadruki, ściany sam kolor | gres, stal-szczotkowana, beton (tMat) | 0–2 m | chmura albo ja, do uzgodnienia |

## E. Pojazdy i deska (moje)

| Przedmiot | Plik | Dziś | Powinien mieć | Jak blisko | Kto |
|---|---|---|---|---|---|
| Lakier aut, autobusów i tramwajów | world/vehicle.js | nadruk lub atlas: rysunek z płótna, odbicia | bez faktury | 1–3 m | ja |
| Opony | world/vehicle.js, cars.js (BLACK) | sam kolor | guma | 1–2 m | ja |
| Zderzaki, listwy, podwozie | world/cars.js | sam kolor | plastik | 1–2 m | ja |
| Wnętrza: siedzenia, deska rozdzielcza | world/vehicle.js (CABIN) | wzór w shaderze: liczone w szybie | dzianina, skora, plastik | 1–2 m, przez szybę | ja |
| Podłoga autobusu i tramwaju | traffic/models.js | sam kolor | guma | 0–2 m w środku | ja |
| Deska gracza: papier ścierny, blat, trucki, kółka | skate/rider.js | sam kolor | grip = beton lub papa (tMat), blat sklejka, trucki stal-szczotkowana, kółka plastik | 1,5–3 m, stale w kadrze | ja: łatka po uzgodnieniu |

## F. Ludzie i zwierzęta (affdc, af528)

| Przedmiot | Plik | Dziś | Powinien mieć | Jak blisko | Kto |
|---|---|---|---|---|---|
| Przechodnie z bliska | people/postacie.js | zdjęcie: tekstury z modeli | sprawdza właściciel | 1–3 m | affdc / af528 |
| Przechodnie z daleka | people/human.js, wardrobe.js | wzór w shaderze: splot i meszek wzorem | dzins, bawelna, dzianina, skora | 3 m i dalej | affdc / af528 |
| Skater (Loki) i jego ubranie | skate/wyglad.js | zdjęcie: tekstury ubioru i `tkaniny.webp` | sprawdza właściciel | 2–3 m, stale w kadrze | affdc / af528 |
| Pozostali skaterzy: deski i rekwizyty | people/skaterzy.js | sam kolor | jak deska gracza | 2–4 m | affdc / af528 |
| Wózki, smycze, psy | people/extras.js | nadruk lub atlas: sierść psów z tekstur; wózek sam kolor | wózek plotno, guma, metal-malowany | 1–3 m | affdc / af528 |
| Scena na patelni: stoły, transparenty, instrumenty | people/patelnia-widok.js, grajkowie-widok.js, typy-widok.js | sam kolor: nadruki z atlasu | plotno, drewno-deski, papier, skora | 1–3 m | affdc / af528 |
| Paczka, hulajnoga, kubek, telefon | people/scenki-*.js, upuszczone.js | sam kolor | papier, metal-malowany, plastik | 1–2 m | affdc / af528 |
| Gołębie | people/birds.js | sam kolor | bez faktury (małe) | 2 m i dalej | nikt |
